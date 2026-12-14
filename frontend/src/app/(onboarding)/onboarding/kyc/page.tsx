'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import { CheckCircle, Clock, XCircle } from 'lucide-react';

type Step = 'id' | 'selfie' | 'status';

export default function KycPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('id');
  const [idType, setIdType] = useState<'BVN' | 'NIN'>('BVN');
  const [idNumber, setIdNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [kycStatus, setKycStatus] = useState<string>('');

  const handleIdSubmit = async () => {
    if (!idNumber) return;
    setLoading(true);
    try {
      await api.post('/kyc/start', { idType, idNumber });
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
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(',')[1];
        await api.post('/kyc/selfie', { imageBase64: base64 });
        toast.success('Selfie submitted');
        setStep('status');
        checkStatus();
      };
      reader.readAsDataURL(file);
    } catch {
      toast.error('Failed to upload selfie');
      setLoading(false);
    }
  };

  const checkStatus = async () => {
    try {
      const res = await api.get('/kyc/status');
      setKycStatus(res.data.status);
      if (res.data.status === 'approved') {
        router.push('/onboarding/salary-account');
      }
    } catch {
      setKycStatus('pending');
    }
  };

  return (
    <div className="text-center">
      <h1 className="text-2xl font-semibold text-gray-850 mb-2">Identity Verification</h1>
      <p className="text-sm text-gray-500 mb-8">We need to verify your identity to enable financial features.</p>

      {step === 'id' && (
        <Card className="max-w-md mx-auto text-left">
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">ID Type</label>
            <div className="flex gap-3">
              {(['BVN', 'NIN'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setIdType(t)}
                  className={`flex-1 py-2.5 rounded-lg border text-sm font-medium cursor-pointer ${
                    idType === t ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-gray-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <Input
            label={`${idType} Number`}
            placeholder={`Enter your ${idType}`}
            value={idNumber}
            onChange={(e) => setIdNumber(e.target.value)}
          />
          <Button className="w-full mt-4" onClick={handleIdSubmit} loading={loading}>
            Continue
          </Button>
        </Card>
      )}

      {step === 'selfie' && (
        <Card className="max-w-md mx-auto">
          <p className="text-sm text-gray-700 mb-4">Take a selfie or upload a photo for biometric verification.</p>
          <label className="block w-full py-12 border-2 border-dashed border-gray-200 rounded-lg cursor-pointer hover:border-primary-300 text-center">
            <p className="text-sm text-gray-500">Click to upload your selfie</p>
            <input type="file" accept="image/*" capture="user" onChange={handleSelfie} className="hidden" />
          </label>
          {loading && <p className="text-sm text-primary-500 mt-3">Uploading...</p>}
        </Card>
      )}

      {step === 'status' && (
        <Card className="max-w-md mx-auto">
          {kycStatus === 'approved' && (
            <div>
              <CheckCircle className="w-16 h-16 text-success mx-auto mb-4" />
              <p className="text-lg font-semibold text-gray-850">Verification Approved!</p>
              <Button className="mt-4" onClick={() => router.push('/onboarding/salary-account')}>Continue</Button>
            </div>
          )}
          {kycStatus === 'pending' && (
            <div>
              <Clock className="w-16 h-16 text-warning mx-auto mb-4" />
              <p className="text-lg font-semibold text-gray-850">Verification Pending</p>
              <p className="text-sm text-gray-500 mt-2">We&apos;re reviewing your submission. This usually takes a few minutes.</p>
              <Button variant="outline" className="mt-4" onClick={checkStatus}>Check Again</Button>
            </div>
          )}
          {kycStatus === 'rejected' && (
            <div>
              <XCircle className="w-16 h-16 text-danger mx-auto mb-4" />
              <p className="text-lg font-semibold text-gray-850">Verification Rejected</p>
              <p className="text-sm text-gray-500 mt-2">Please try again with clearer documents.</p>
              <Button className="mt-4" onClick={() => setStep('id')}>Try Again</Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
