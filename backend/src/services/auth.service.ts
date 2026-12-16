import { Prisma, PrismaClient, TokenType, User } from '@prisma/client';
import * as argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { Env } from '../config/env';
import { AuditService } from './audit.service';
import { hashToken, randomToken } from '../lib/crypto';
import { EmailProvider } from '../providers/email.provider';
import { NotificationsService } from './notifications.service';
import { BadRequestError, ConflictError, ForbiddenError, UnauthorizedError } from '../lib/errors';
import { timingSafeEqual } from 'crypto';

const HOUR = 60 * 60 * 1000;
const TOKEN_TTL: Record<TokenType, number> = {
  EMAIL_VERIFY: 24 * HOUR,
  PASSWORD_RESET: 1 * HOUR,
  REFRESH: 30 * 24 * HOUR,
};

/** Constant-time comparison that does not leak the expected length. */
function equalSecrets(given: string, expected: string) {
  const a = Buffer.from(hashToken(given));
  const b = Buffer.from(hashToken(expected));
  return a.length === b.length && timingSafeEqual(a, b);
}

export const ARGON2_OPTS = {
  memoryCost: 16384,
  timeCost: 2,
  parallelism: 1,
};

export class AuthService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly config: Env,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly email: EmailProvider,
  ) {}

  async signup(dto: { email: string; password: string; confirmPassword: string; firstName: string; lastName: string }, ip?: string) {
    if (dto.password !== dto.confirmPassword) throw new BadRequestError('Passwords do not match');
    const email = dto.email.trim().toLowerCase();
    const genericReply = { message: 'Check your email for a verification link.' };

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      if (!existing.emailVerifiedAt) await this.sendVerificationEmail(existing);
      return genericReply;
    }

    const user = await this.prisma.user.create({
      data: { email, firstName: dto.firstName.trim(), lastName: dto.lastName.trim(), passwordHash: await argon2.hash(dto.password, ARGON2_OPTS) },
    });
    await this.audit.log({ action: 'auth.signup', actorId: user.id, entityType: 'User', entityId: user.id, ip });
    await this.sendVerificationEmail(user);
    return genericReply;
  }

  /**
   * Creates the first administrator.
   *
   * Two things must both hold: the caller knows ADMIN_SETUP_KEY, and no admin
   * exists yet. The key alone would let anyone who ever saw it mint admins
   * forever; the count alone would let a stranger claim a fresh deployment.
   * Once an admin exists, further ones are granted from inside the admin area.
   *
   * The account is created already verified: there is no inbox to click
   * through on a deployment whose mail provider may not be configured, and the
   * setup key is the thing being trusted here, not the address.
   */
  async adminSignup(
    dto: {
      email: string;
      password: string;
      confirmPassword: string;
      firstName: string;
      lastName: string;
      setupKey: string;
    },
    ip?: string,
  ) {
    const expected = this.config.ADMIN_SETUP_KEY;
    if (!expected) {
      throw new ForbiddenError(
        'Administrator signup is disabled. Set ADMIN_SETUP_KEY on the server to enable it.',
      );
    }
    if (!equalSecrets(dto.setupKey, expected)) {
      throw new UnauthorizedError('That setup key is not correct.');
    }

    const admins = await this.prisma.user.count({ where: { role: 'ADMIN' } });
    if (admins > 0) {
      throw new ConflictError(
        'An administrator account already exists. Ask them to grant you access from Settings.',
      );
    }

    if (dto.password !== dto.confirmPassword) throw new BadRequestError('Passwords do not match');
    const email = dto.email.trim().toLowerCase();

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictError(
        'That email is already registered. Sign in as that user and have an administrator grant access instead.',
      );
    }

    const user = await this.prisma.user.create({
      data: {
        email,
        firstName: dto.firstName.trim(),
        lastName: dto.lastName.trim(),
        passwordHash: await argon2.hash(dto.password, ARGON2_OPTS),
        role: 'ADMIN',
        emailVerifiedAt: new Date(),
      },
    });
    await this.audit.log({
      action: 'auth.admin_signup', actorId: user.id, entityType: 'User', entityId: user.id, ip,
    });

    return { message: 'Administrator account created. You can sign in now.' };
  }

  async verifyEmail(token: string) {
    const record = await this.useToken(token, 'EMAIL_VERIFY');
    const user = await this.prisma.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: new Date() } });
    await this.audit.log({ action: 'auth.email_verified', actorId: user.id, entityType: 'User', entityId: user.id });
    await this.notifications.notify({
      userId: user.id, type: 'account.welcome', title: 'Welcome to PaySplit',
      body: 'Your email is verified. Next, complete identity verification to get your salary account.',
      dedupeKey: `welcome:${user.id}`,
    });
    const tokens = await this.issueTokens(user);
    return { message: 'Email verified.', ...tokens };
  }

  async resendVerification(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (user && !user.emailVerifiedAt) await this.sendVerificationEmail(user);
    return { message: 'If the account exists and is unverified, a new link has been sent.' };
  }

  async login(emailInput: string, password: string, ip?: string, userAgent?: string) {
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    const ok = user
      ? await argon2.verify(user.passwordHash, password)
      : await argon2.verify(await dummyHash, password).then(() => false);

    if (!user || !ok) {
      await this.audit.log({ action: 'auth.login_failed', actorId: user?.id, ip, metadata: { email } });
      throw new UnauthorizedError('Invalid email or password');
    }

    await this.audit.log({ action: 'auth.login', actorId: user.id, ip, metadata: { userAgent } });
    await this.notifications.notify({
      userId: user.id, type: 'security.new_login', title: 'New sign-in to your account',
      body: `We noticed a new sign-in to your PaySplit account${ip ? ` from IP ${ip}` : ''}. If this wasn't you, reset your password now.`,
      dedupeKey: `login:${user.id}:${Date.now()}`,
    });
    return this.issueTokens(user);
  }

  async refresh(refreshToken: string) {
    const record = await this.prisma.authToken.findUnique({
      where: { tokenHash: hashToken(refreshToken) }, include: { user: true },
    });
    if (!record || record.type !== 'REFRESH') throw new UnauthorizedError('Invalid refresh token');

    if (record.usedAt) {
      await this.revokeAllRefreshTokens(record.userId);
      await this.audit.log({ action: 'auth.refresh_reuse_detected', actorId: record.userId });
      throw new UnauthorizedError('Refresh token already used. Please log in again.');
    }
    if (record.expiresAt < new Date()) throw new UnauthorizedError('Refresh token expired');

    await this.prisma.authToken.update({ where: { id: record.id }, data: { usedAt: new Date() } });
    return this.issueTokens(record.user);
  }

  async logout(refreshToken: string) {
    await this.prisma.authToken.updateMany({
      where: { tokenHash: hashToken(refreshToken), type: 'REFRESH', usedAt: null },
      data: { usedAt: new Date() },
    });
    return { message: 'Logged out' };
  }

  async forgotPassword(email: string, ip?: string) {
    const user = await this.prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (user) {
      const token = await this.createToken(user.id, 'PASSWORD_RESET');
      const link = `${this.config.APP_URL}/api/v1/auth/reset-password?token=${token}`;
      await this.email.send({
        to: user.email, subject: 'Reset your PaySplit password',
        text: `Hi ${user.firstName},\n\nReset your password here (valid for 1 hour): ${link}\n\nIf you didn't ask for this, ignore this email.`,
        html: `<p>Hi ${user.firstName},</p><p><a href="${link}">Reset your password</a> (valid for 1 hour).</p><p>If you didn't ask for this, ignore this email.</p>`,
        idempotencyKey: `reset:${hashToken(token)}`,
      }).catch((err: Error) => console.warn(`Reset email to user ${user.id} not sent: ${err.message}`));
      await this.audit.log({ action: 'auth.password_reset_requested', actorId: user.id, ip });
    }
    return { message: 'If the account exists, a reset link has been sent.' };
  }

  async resetPassword(dto: { token: string; password: string; confirmPassword: string }, ip?: string) {
    if (dto.password !== dto.confirmPassword) throw new BadRequestError('Passwords do not match');
    const record = await this.useToken(dto.token, 'PASSWORD_RESET');
    await this.prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash: await argon2.hash(dto.password, ARGON2_OPTS), passwordChangedAt: new Date() },
    });
    await this.revokeAllRefreshTokens(record.userId);
    await this.audit.log({ action: 'auth.password_reset', actorId: record.userId, ip });
    return { message: 'Password updated. Please log in again.' };
  }

  async changePassword(userId: string, current: string, next: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!(await argon2.verify(user.passwordHash, current))) throw new BadRequestError('Current password is incorrect');
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await argon2.hash(next, ARGON2_OPTS), passwordChangedAt: new Date() },
    });
    await this.revokeAllRefreshTokens(userId);
    await this.audit.log({ action: 'auth.password_changed', actorId: userId });
    return { message: 'Password changed. Please log in again on your other devices.' };
  }

  me(user: User) {
    return {
      id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName,
      phone: user.phone, country: user.country, salaryDay: user.salaryDay,
      emailVerified: !!user.emailVerifiedAt, kycStatus: user.kycStatus, role: user.role,
      createdAt: user.createdAt,
      // Null means never changed since signup, which the page says in words.
      passwordChangedAt: user.passwordChangedAt,
      emailNotifications: {
        salary: user.notifySalaryEmail,
        splits: user.notifySplitEmail,
        transfers: user.notifyTransferEmail,
      },
    };
  }

  async updateProfile(userId: string, dto: {
    firstName?: string; lastName?: string; phone?: string; country?: string; salaryDay?: number;
    emailNotifications?: { salary?: boolean; splits?: boolean; transfers?: boolean };
  }) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        firstName: dto.firstName?.trim(), lastName: dto.lastName?.trim(),
        phone: dto.phone?.trim(), country: dto.country, salaryDay: dto.salaryDay,
        notifySalaryEmail: dto.emailNotifications?.salary,
        notifySplitEmail: dto.emailNotifications?.splits,
        notifyTransferEmail: dto.emailNotifications?.transfers,
      },
    });
    await this.audit.log({ action: 'user.profile_updated', actorId: userId, entityType: 'User', entityId: userId });
    return this.me(user);
  }

  private async issueTokens(user: User) {
    const accessToken = jwt.sign({ sub: user.id, role: user.role }, this.config.JWT_ACCESS_SECRET, { expiresIn: '15m' });
    const refreshToken = await this.createToken(user.id, 'REFRESH');
    return { accessToken, refreshToken, tokenType: 'Bearer', expiresIn: 900 };
  }

  private async createToken(userId: string, type: TokenType) {
    const token = randomToken();
    await this.prisma.authToken.create({
      data: { userId, type, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + TOKEN_TTL[type]) },
    });
    return token;
  }

  private async createCode(userId: string, type: TokenType) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    await this.prisma.authToken.create({
      data: { userId, type, tokenHash: hashToken(code), expiresAt: new Date(Date.now() + TOKEN_TTL[type]) },
    });
    return code;
  }

  private async useToken(token: string, type: TokenType) {
    const record = await this.prisma.authToken.findUnique({ where: { tokenHash: hashToken(token) } });
    if (!record || record.type !== type || record.usedAt || record.expiresAt < new Date()) {
      throw new BadRequestError('This link is invalid or has expired');
    }
    const { count } = await this.prisma.authToken.updateMany({
      where: { id: record.id, usedAt: null }, data: { usedAt: new Date() },
    });
    if (count === 0) throw new BadRequestError('This link is invalid or has expired');
    return record;
  }

  private revokeAllRefreshTokens(userId: string) {
    return this.prisma.authToken.updateMany({
      where: { userId, type: 'REFRESH', usedAt: null }, data: { usedAt: new Date() },
    });
  }

  private async sendVerificationEmail(user: User) {
    try {
      console.log(`[EMAIL] Sending verification to ${user.email} for user ${user.id}`);
      const code = await this.createCode(user.id, 'EMAIL_VERIFY');
      await this.email.send({
        to: user.email, subject: 'Verify your PaySplit email',
        text: `Hi ${user.firstName},\n\nYour verification code is: ${code}\n\nThis code is valid for 24 hours.\n\nPaySplit`,
        html: `<p>Hi ${user.firstName},</p><p>Your verification code is:</p><h1 style="letter-spacing:8px;font-size:32px;text-align:center">${code}</h1><p>This code is valid for 24 hours.</p><p>PaySplit</p>`,
        idempotencyKey: `verify:${user.id}:${code}`,
      });
      console.log(`[EMAIL] Verification sent successfully to ${user.email}`);
    } catch (err) {
      console.error(`[EMAIL] FAILED to send verification to ${user.email}: ${(err as Error).message}`);
    }
  }
}

const dummyHash = argon2.hash(randomToken());
