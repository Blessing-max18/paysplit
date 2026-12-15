'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { toast } from 'sonner';
import { CheckCircle, Clock, XCircle, Upload, ArrowLeft, Shield } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

type Step = 'id' | 'selfie' | 'status';

export default function KycPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [step, setStep] = useState<Step>('id');
  const [idType, setIdType] = useState<'BVN' | 'NIN'>('BVN');
  const [idNumber, setIdNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [loading, setLoading] = useState(false);
  const [kycStatus, setKycStatus] = useState<string>('');

  const handleIdSubmit = async () => {
    if (!idNumber || !dateOfBirth) {
      toast.error('Enter your ID number and date of birth');
      return;
    }
    setLoading(true);
    try {
      await api.post('/kyc/identity', {
        idType,
        idNumber,
        firstName: user?.firstName || '',
        lastName: user?.lastName || '',
        dateOfBirth,
      });
      toast.success('Identity submitted');
      setStep('selfie');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to submit identity');
    } finally {
      setLoading(false);
    }
  };

  const handleSelfie = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const selfieImage = reader.result as string;
        await api.post('/kyc/selfie', { idNumber, selfieImage });
        toast.success('Selfie submitted');
        setStep('status');
        await checkStatus();
      } catch (err: any) {
        toast.error(err.response?.data?.message || 'Failed to upload selfie');
      } finally {
        setLoading(false);
      }
    };
    reader.onerror = () => {
      toast.error('Failed to read image');
      setLoading(false);
    };
    reader.readAsDataURL(file);
  };

  const checkStatus = async () => {
    try {
      const res = await api.get('/kyc/status');
      setKycStatus(res.data.status);
      queryClient.invalidateQueries({ queryKey: ['user', 'me'] });
      if (res.data.status === 'APPROVED') {
        router.push('/onboarding/salary-account');
      }
    } catch {
      setKycStatus('PENDING');
    }
  };

  const stepIndex = step === 'id' ? 0 : step === 'selfie' ? 1 : 2;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-gray-50">
      <div className="w-full max-w-[520px]">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <Image src="/images/logo-icon.svg" alt="PaySplit" width={48} height={48} />
        </div>

        <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
          {/* Back button */}
          <Link href="/onboarding/welcome" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6">
            <ArrowLeft className="w-4 h-4" />
            Back to Checklist
          </Link>

          {/* Icon + Title */}
          <div className="text-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-blue-500" />
            </div>
            <h1 className="text-xl font-semibold text-gray-850">Identity Verification</h1>
            <p className="text-sm text-gray-500 mt-1.5">
              We need to verify your identity to enable financial features.
            </p>
          </div>

          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-8">
            {['ID Verification', 'Selfie Upload', 'Review'].map((label, i) => (
              <div key={i} className="flex-1">
                <div className={`h-1 rounded-full mb-1.5 ${i <= stepIndex ? 'bg-primary-500' : 'bg-gray-200'}`} />
                <p className={`text-[11px] font-medium ${i <= stepIndex ? 'text-primary-600' : 'text-gray-400'}`}>{label}</p>
              </div>
            ))}
          </div>

          {step === 'id' && (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">ID Type</label>
                <div className="grid grid-cols-2 gap-3">
                  {(['BVN', 'NIN'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setIdType(t)}
                      className={`py-3 rounded-xl border text-sm font-medium cursor-pointer transition-all ${
                        idType === t
                          ? 'border-primary-500 bg-primary-50 text-primary-700 ring-1 ring-primary-500/20'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                    >
                      {t === 'BVN' ? 'Bank Verification Number' : 'National ID Number'}
                    </button>
                  ))}
                </div>
              </div>

              <Input
                label={`${idType} Number`}
                placeholder={`Enter your ${idType === 'BVN' ? '11-digit BVN' : '11-digit NIN'}`}
                value={idNumber}
                onChange={(e) => setIdNumber(e.target.value)}
                maxLength={11}
              />

              <Input
                label="Date of Birth"
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />

              <p className="text-xs text-gray-400">
                Your {idType} is used solely for identity verification and is securely encrypted.
              </p>

              <Button className="w-full" onClick={handleIdSubmit} loading={loading}>
                Continue
              </Button>

              <button
                onClick={() => router.push('/dashboard')}
                className="w-full text-sm text-gray-500 hover:text-gray-700 cursor-pointer"
              >
                Skip for now
              </button>
            </div>
          )}

          {step === 'selfie' && (
            <div className="space-y-5">
              <p className="text-sm text-gray-600 text-center">
                Take a selfie or upload a photo for biometric verification. Ensure good lighting and a clear view of your face.
              </p>

              <label className="block w-full py-16 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-primary-300 hover:bg-primary-50/20 text-center transition-all">
                <Upload className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="text-sm font-medium text-gray-600">Click to upload your selfie</p>
                <p className="text-xs text-gray-400 mt-1">JPG, PNG up to 5MB</p>
                <input type="file" accept="image/*" capture="user" onChange={handleSelfie} className="hidden" />
              </label>

              {loading && (
                <div className="flex items-center justify-center gap-2 text-sm text-primary-500">
                  <div className="animate-spin w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full" />
                  Uploading...
                </div>
              )}

              <button onClick={() => setStep('id')} className="w-full text-sm text-gray-500 hover:text-gray-700 cursor-pointer">
                ← Back to ID verification
              </button>
            </div>
          )}

          {step === 'status' && (
            <div className="text-center space-y-4">
              {kycStatus === 'APPROVED' && (
                <>
                  <CheckCircle className="w-16 h-16 text-green-500 mx-auto" />
                  <h2 className="text-lg font-semibold text-gray-850">Verification Approved!</h2>
                  <p className="text-sm text-gray-500">Your identity has been verified successfully.</p>
                  <Button className="w-full" onClick={() => router.push('/onboarding/salary-account')}>
                    Continue to Salary Setup
                  </Button>
                </>
              )}
              {(kycStatus === 'PENDING' || !kycStatus) && (
                <>
                  <Clock className="w-16 h-16 text-amber-500 mx-auto" />
                  <h2 className="text-lg font-semibold text-gray-850">Verification In Progress</h2>
                  <p className="text-sm text-gray-500">We&apos;re reviewing your submission. This usually takes a few minutes.</p>
                  <div className="flex gap-3">
                    <Button variant="outline" className="flex-1" onClick={checkStatus}>Check Status</Button>
                    <Button className="flex-1" onClick={() => router.push('/dashboard')}>
                      Skip for now
                    </Button>
                  </div>
                </>
              )}
              {kycStatus === 'REJECTED' && (
                <>
                  <XCircle className="w-16 h-16 text-red-500 mx-auto" />
                  <h2 className="text-lg font-semibold text-gray-850">Verification Failed</h2>
                  <p className="text-sm text-gray-500">Please try again with clearer documents.</p>
                  <Button className="w-full" onClick={() => setStep('id')}>Try Again</Button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
