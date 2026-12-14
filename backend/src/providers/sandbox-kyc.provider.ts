import {
  IdentityLookup,
  IdentityType,
  Liveness,
  SelfieMatch,
  VerificationProvider,
} from './verification.provider';

export class SandboxKycProvider implements VerificationProvider {
  readonly name = 'sandbox';

  async lookupIdentity(_type: IdentityType, idNumber: string): Promise<IdentityLookup> {
    if (idNumber === '00000000000') return { found: false };
    return { found: true, firstName: 'Sandbox', lastName: 'User' };
  }

  async matchSelfie(_type: IdentityType, _idNumber: string, _imageBase64: string): Promise<SelfieMatch> {
    return { match: true, confidence: 99 };
  }

  async checkLiveness(_imageBase64: string): Promise<Liveness> {
    return { live: true, probability: 99 };
  }
}
