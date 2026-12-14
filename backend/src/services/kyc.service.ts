import pino from 'pino';
import { createHmac, timingSafeEqual } from 'crypto';
import { IdType, KycCheck, PrismaClient } from '@prisma/client';
import { Env } from '../config/env';
import { AuthUser } from '../types/auth';
import { AuditService } from './audit.service';
import { NotificationsService } from './notifications.service';
import { AccountsService } from './accounts.service';
import { decideSelfie, reasonMessages } from './kyc-decision';
import { VerificationProvider, VerificationProviderError } from '../providers/verification.provider';
import { BadGatewayError, BadRequestError, ConflictError } from '../lib/errors';

const logger = pino({ name: 'kyc' });

export class KycRegionRouter {
  constructor(private readonly dojah: VerificationProvider) {}

  providerFor(country: string | null): VerificationProvider {
    switch (country) {
      case 'NG':
        return this.dojah;
      default:
        throw new BadRequestError('Identity verification is not available in your country yet.');
    }
  }
}

export class KycService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly router: KycRegionRouter,
    private readonly accounts: AccountsService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly config: Env,
  ) {}

  async status(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const check = await this.latestCheck(userId);
    return {
      status: user.kycStatus,
      idType: check?.idType ?? null,
      idNumberMasked: check ? `*******${check.idLast4}` : null,
      attempts: check?.attempts ?? 0,
      reason: check?.reason ? (reasonMessages[check.reason] ?? check.reason) : null,
      nextStep: nextStep(user.kycStatus, check, !!(user.country && user.phone)),
    };
  }

  async submitIdentity(current: AuthUser, idType: 'BVN' | 'NIN', idNumber: string, ip?: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: current.id } });
    if (user.kycStatus === 'APPROVED') throw new ConflictError('You are already verified');
    if (user.kycStatus === 'REJECTED') {
      throw new ConflictError('Verification was rejected. Please contact support.');
    }
    if (!user.country || !user.phone) {
      throw new BadRequestError('Add your country and phone number first');
    }

    const provider = this.router.providerFor(user.country);
    let lookup;
    try {
      lookup = await provider.lookupIdentity(idType, idNumber);
    } catch (err) {
      logger.warn(`Identity lookup failed: ${(err as Error).message}`);
      throw new BadGatewayError('Verification is temporarily unavailable. Please try again.');
    }

    const status = lookup.found ? 'IN_PROGRESS' : 'ACTION_REQUIRED';
    const check = await this.prisma.$transaction(async (tx) => {
      const created = await tx.kycCheck.create({
        data: {
          userId: user.id,
          provider: provider.name,
          idType,
          idLast4: idNumber.slice(-4),
          idHash: this.hashId(idType, idNumber),
          status,
          reason: lookup.found ? null : 'ID_NOT_FOUND',
        },
      });
      await tx.user.update({ where: { id: user.id }, data: { kycStatus: status } });
      return created;
    });

    await this.audit.log({
      action: 'kyc.identity_submitted',
      actorId: user.id,
      entityType: 'KycCheck',
      entityId: check.id,
      ip,
      metadata: { idType, found: lookup.found },
    });
    return this.status(user.id);
  }

  async submitSelfie(current: AuthUser, idNumber: string, selfieImage: string, ip?: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: current.id } });
    if (user.kycStatus === 'APPROVED') throw new ConflictError('You are already verified');

    const check = await this.latestCheck(user.id);
    if (!check || check.reason === 'ID_NOT_FOUND' || !['IN_PROGRESS', 'ACTION_REQUIRED'].includes(check.status)) {
      throw new BadRequestError('Submit a valid BVN or NIN first');
    }
    if (!this.sameId(check, idNumber)) {
      throw new BadRequestError('Use the same ID number you submitted in the identity step');
    }

    const provider = this.router.providerFor(user.country);
    let face, liveness;
    try {
      [face, liveness] = await Promise.all([
        provider.matchSelfie(check.idType, idNumber, selfieImage),
        provider.checkLiveness(selfieImage),
      ]);
    } catch (err) {
      if (!(err instanceof VerificationProviderError)) throw err;
      logger.warn(`Selfie check failed: ${err.message}`);
      throw new BadGatewayError('Verification is temporarily unavailable. Your attempt was not counted.');
    }

    const attempt = check.attempts + 1;
    const decision = decideSelfie(
      face,
      liveness,
      { minFaceMatch: this.config.KYC_MIN_FACE_MATCH, minLiveness: this.config.KYC_MIN_LIVENESS },
      attempt,
    );

    await this.prisma.$transaction([
      this.prisma.kycCheck.update({
        where: { id: check.id },
        data: {
          attempts: attempt,
          status: decision.status,
          reason: decision.reason,
          faceMatchScore: face.confidence,
          livenessScore: liveness.probability,
        },
      }),
      this.prisma.user.update({ where: { id: user.id }, data: { kycStatus: decision.status } }),
    ]);

    await this.audit.log({
      action: 'kyc.selfie_submitted',
      actorId: user.id,
      entityType: 'KycCheck',
      entityId: check.id,
      ip,
      metadata: { result: decision.status, reason: decision.reason, attempt },
    });

    if (decision.status === 'APPROVED') {
      await this.notifications.notify({
        userId: user.id,
        type: 'kyc.approved',
        title: 'Identity verified',
        body: 'Your identity is verified. Your salary account is being set up and you can now activate split rules.',
        dedupeKey: `kyc-approved:${user.id}`,
      });
      try {
        await this.accounts.provision(user.id, check.idType === IdType.BVN ? idNumber : undefined);
      } catch (err) {
        logger.warn(`KYC approved but salary account not created yet: ${(err as Error).message}`);
      }
    } else {
      await this.notifications.notify({
        userId: user.id,
        type: decision.status === 'REJECTED' ? 'kyc.rejected' : 'kyc.action_required',
        title: decision.status === 'REJECTED' ? 'Identity verification unsuccessful' : 'Action needed on your verification',
        body: reasonMessages[decision.reason!] ?? 'Please try again.',
        dedupeKey: `kyc-result:${check.id}:${attempt}`,
      });
    }

    return this.status(user.id);
  }

  private latestCheck(userId: string) {
    return this.prisma.kycCheck.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } });
  }

  private hashId(type: IdType, idNumber: string) {
    return createHmac('sha256', this.config.ENCRYPTION_KEY).update(`${type}:${idNumber}`).digest('hex');
  }

  private sameId(check: KycCheck, idNumber: string) {
    const a = Buffer.from(check.idHash);
    const b = Buffer.from(this.hashId(check.idType, idNumber));
    return a.length === b.length && timingSafeEqual(a, b);
  }
}

function nextStep(status: string, check: KycCheck | null, profileComplete: boolean) {
  if (!profileComplete) return 'Add your country and phone number.';
  switch (status) {
    case 'NOT_STARTED': return 'Submit your BVN or NIN.';
    case 'IN_PROGRESS': return 'Take a selfie to finish.';
    case 'ACTION_REQUIRED':
      return check?.reason === 'ID_NOT_FOUND'
        ? 'Re-submit a valid BVN or NIN.'
        : 'Retake your selfie.';
    case 'APPROVED': return null;
    case 'REJECTED': return 'Contact support to review your verification.';
    default: return null;
  }
}
