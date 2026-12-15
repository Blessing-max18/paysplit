'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { useUpdateProfile } from '@/hooks/use-auth';
import { toast } from 'sonner';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Upload,
  CheckCircle2,
  User,
} from 'lucide-react';

const STEPS = [
  { key: 'profile', label: 'Profile Basics' },
  { key: 'identity', label: 'Identity Verification' },
  { key: 'biometric', label: 'Biometrics Liveness' },
];

export default function KycPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const updateProfile = useUpdateProfile();

  const [step, setStep] = useState(0);
  const [completed, setCompleted] = useState<boolean[]>([false, false, false]);

  // Profile basics
  const [country, setCountry] = useState(user?.country || 'NG');
  const [phone, setPhone] = useState(user?.phone || '');

  // Identity
  const [region, setRegion] = useState<'NG' | 'INTL'>('NG');
  const [ngMethod, setNgMethod] = useState<'BVN' | 'NIN'>('BVN');
  const [intlMethod, setIntlMethod] = useState<'PASSPORT' | 'DRIVERS'>('PASSPORT');
  const [idNumber, setIdNumber] = useState('');
  const [dob, setDob] = useState('');
  const [docName, setDocName] = useState('');
  const [submittingId, setSubmittingId] = useState(false);

  // Biometric
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [approved, setApproved] = useState(false);

  const markDone = (i: number) =>
    setCompleted((prev) => prev.map((v, idx) => (idx === i ? true : v)));

  // ---- Camera handling ----
  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraReady(true);
      setCameraError(false);
    } catch {
      setCameraError(true);
      setCameraReady(false);
    }
  }, []);

  useEffect(() => {
    if (step === 2 && !approved) startCamera();
    return () => stopCamera();
  }, [step, approved, startCamera, stopCamera]);

  // ---- Submits ----
  const handleProfile = () => {
    if (!phone || phone.trim().length < 7) {
      toast.error('Enter a valid phone number');
      return;
    }
    updateProfile.mutate(
      { country, phone },
      {
        onSuccess: () => {
          markDone(0);
          setStep(1);
        },
      }
    );
  };

  const handleIdentity = async () => {
    if (region === 'INTL') {
      toast.error('International verification is coming soon — please use Nigeria Identity for now.');
      return;
    }
    if (!idNumber || idNumber.length < 10) {
      toast.error(`Enter a valid ${ngMethod}`);
      return;
    }
    if (!dob) {
      toast.error('Enter your date of birth');
      return;
    }
    setSubmittingId(true);
    try {
      await api.post('/kyc/identity', {
        idType: ngMethod,
        idNumber,
        firstName: user?.firstName || '',
        lastName: user?.lastName || '',
        dateOfBirth: dob,
      });
      toast.success('Identity submitted');
      markDone(1);
      setStep(2);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to submit identity');
    } finally {
      setSubmittingId(false);
    }
  };

  const submitSelfie = async (selfieImage: string) => {
    setCapturing(true);
    try {
      await api.post('/kyc/selfie', { idNumber, selfieImage });
      let status = '';
      try {
        const res = await api.get('/kyc/status');
        status = res.data.status;
      } catch {
        /* ignore */
      }
      queryClient.invalidateQueries({ queryKey: ['user', 'me'] });
      queryClient.invalidateQueries({ queryKey: ['kyc'] });
      stopCamera();
      markDone(2);
      if (status === 'APPROVED') {
        setApproved(true);
      } else {
        toast.success('Submitted. We are reviewing your verification.');
        router.push('/dashboard');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Verification failed. Please try again.');
    } finally {
      setCapturing(false);
    }
  };

  const handleTakeShot = async () => {
    const video = videoRef.current;
    if (!cameraReady || !video) {
      toast.error('Camera is not ready');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 480;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      toast.error('Could not capture image');
      return;
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const selfieImage = canvas.toDataURL('image/jpeg', 0.85);
    await submitSelfie(selfieImage);
  };

  const handleFallbackUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => submitSelfie(reader.result as string);
    reader.onerror = () => toast.error('Failed to read image');
    reader.readAsDataURL(file);
  };

  // ---- Navigation ----
  const handlePrevious = () => {
    if (step === 0) {
      router.push('/onboarding/welcome');
    } else {
      stopCamera();
      setStep(step - 1);
    }
  };

  const handleSkip = () => {
    if (step < 2) {
      setStep(step + 1);
    } else {
      stopCamera();
      router.push('/dashboard');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-850">Complete KYC</h1>
        <p className="text-sm text-gray-400 mt-0.5">
          <Link href="/dashboard" className="text-primary-500 hover:text-primary-600">
            Dashboard
          </Link>
          {' / '}
          <span className="text-gray-500">Onboarding</span>
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex flex-col lg:flex-row">
          {/* Sidebar */}
          <aside className="lg:w-[320px] shrink-0 bg-primary-50/40 border-b lg:border-b-0 lg:border-r border-gray-100 p-6 lg:p-8">
            <div className="flex justify-center mb-8">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-b from-gray-100 to-gray-200 flex items-center justify-center">
                <User className="w-9 h-9 text-gray-400" />
              </div>
            </div>

            <ol className="relative space-y-6">
              {STEPS.map((s, i) => {
                const isDone = completed[i];
                const isActive = step === i;
                return (
                  <li key={s.key} className="flex items-center gap-3">
                    <span
                      className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                        isDone
                          ? 'border-primary-500 bg-primary-500 text-white'
                          : isActive
                          ? 'border-primary-500 bg-white text-primary-500'
                          : 'border-gray-300 bg-white text-transparent'
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      ) : (
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isActive ? 'bg-primary-500' : 'bg-gray-300'
                          }`}
                        />
                      )}
                    </span>
                    <span
                      className={`text-sm ${
                        isActive
                          ? 'font-semibold text-primary-600'
                          : isDone
                          ? 'text-gray-700'
                          : 'text-gray-400'
                      }`}
                    >
                      {s.label}
                    </span>
                  </li>
                );
              })}
            </ol>

            <p className="mt-10 text-xs text-gray-400 leading-relaxed">
              We&apos;ll use this number for verification and messages about your account.
            </p>
          </aside>

          {/* Content */}
          <section className="flex-1 p-6 lg:p-8">
            {/* Top nav */}
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={handlePrevious}
                className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              {!approved && (
                <button
                  onClick={handleSkip}
                  className="inline-flex items-center gap-1 text-sm text-primary-500 hover:text-primary-600 cursor-pointer"
                >
                  Skip step
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* STEP 1 — Profile basics */}
            {step === 0 && (
              <div className="max-w-md">
                <h2 className="text-lg font-semibold text-gray-850">Profile Basics</h2>
                <p className="text-sm text-gray-500 mt-1 mb-6">
                  Select your operating region and default currency for salary processing.
                </p>

                <div className="space-y-5">
                  <Select
                    label="Country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    options={[
                      { value: 'NG', label: 'Nigeria' },
                      { value: 'GH', label: 'Ghana' },
                      { value: 'KE', label: 'Kenya' },
                      { value: 'ZA', label: 'South Africa' },
                    ]}
                  />

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Mobile Phone Number
                    </label>
                    <div className="flex gap-2">
                      <div className="flex items-center gap-1 px-3 h-11 rounded-lg border border-gray-200 bg-white text-sm text-gray-600 shrink-0">
                        +234
                      </div>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="803 458 7890"
                        className="flex-1 h-11 px-3.5 rounded-lg border border-gray-200 text-sm bg-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none"
                      />
                    </div>
                  </div>

                  <button
                    onClick={handleProfile}
                    disabled={updateProfile.isPending}
                    className="w-full h-12 rounded-xl bg-primary-500 text-white text-sm font-medium hover:bg-primary-600 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {updateProfile.isPending ? 'Saving…' : 'Continue'}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2 — Identity */}
            {step === 1 && (
              <div className="max-w-md">
                <h2 className="text-lg font-semibold text-gray-850">Select Verification Region</h2>
                <p className="text-sm text-gray-500 mt-1 mb-6">
                  Provide government identification credentials corresponding to your country.
                </p>

                {/* Region cards */}
                <div className="grid grid-cols-2 gap-3 mb-6">
                  {([
                    { key: 'NG', title: 'Nigeria Identity', sub: 'BVN + NIN' },
                    { key: 'INTL', title: 'International ID', sub: 'Passport / Driver’s License' },
                  ] as const).map((opt) => (
                    <button
                      key={opt.key}
                      onClick={() => setRegion(opt.key)}
                      className={`flex items-start justify-between gap-2 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                        region === opt.key
                          ? 'border-primary-500 ring-1 ring-primary-500/20 bg-primary-50/40'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <span>
                        <span className="block text-sm font-medium text-gray-850">{opt.title}</span>
                        <span className="block text-xs text-gray-400 mt-0.5">{opt.sub}</span>
                      </span>
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          region === opt.key ? 'border-primary-500' : 'border-gray-300'
                        }`}
                      >
                        {region === opt.key && (
                          <span className="h-2 w-2 rounded-full bg-primary-500" />
                        )}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Method */}
                <label className="block text-[13px] font-medium text-gray-700 mb-2">
                  Select Identity Verification Method <span className="text-danger">*</span>
                </label>

                {region === 'NG' ? (
                  <>
                    <div className="inline-flex rounded-lg border border-gray-200 p-1 mb-4">
                      {([
                        { key: 'BVN', label: 'Bank Verification Number (BVN)' },
                        { key: 'NIN', label: 'National ID (NIN)' },
                      ] as const).map((m) => (
                        <button
                          key={m.key}
                          onClick={() => setNgMethod(m.key)}
                          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                            ngMethod === m.key
                              ? 'bg-primary-500 text-white'
                              : 'text-gray-600 hover:text-gray-800'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    <Input
                      placeholder="e.g. 22234916239"
                      value={idNumber}
                      onChange={(e) => setIdNumber(e.target.value)}
                      maxLength={11}
                    />
                    <p className="text-xs text-gray-400 mt-2 leading-relaxed">
                      Dial *565*0# on your registered mobile number to check {ngMethod}. Your
                      identifier is securely encrypted and transmitted via secure TLS to the approved
                      verification provider. It is never logged in plaintext.
                    </p>

                    <div className="mt-4">
                      <Input
                        label="Date of Birth"
                        type="date"
                        value={dob}
                        onChange={(e) => setDob(e.target.value)}
                      />
                    </div>

                    <button
                      onClick={handleIdentity}
                      disabled={submittingId}
                      className="mt-6 w-full h-12 rounded-xl bg-primary-500 text-white text-sm font-medium hover:bg-primary-600 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {submittingId ? 'Verifying…' : `Verify ${ngMethod}`}
                    </button>
                  </>
                ) : (
                  <>
                    <div className="inline-flex rounded-lg border border-gray-200 p-1 mb-4">
                      {([
                        { key: 'PASSPORT', label: 'Passport' },
                        { key: 'DRIVERS', label: "Driver's License" },
                      ] as const).map((m) => (
                        <button
                          key={m.key}
                          onClick={() => setIntlMethod(m.key)}
                          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                            intlMethod === m.key
                              ? 'bg-primary-500 text-white'
                              : 'text-gray-600 hover:text-gray-800'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    <label className="block w-full py-10 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-primary-300 hover:bg-primary-50/20 text-center transition-all">
                      <Upload className="w-7 h-7 text-gray-300 mx-auto mb-2" />
                      <p className="text-sm text-gray-600">
                        <span className="text-primary-500 font-medium">Click to upload</span> or drag and drop
                      </p>
                      <p className="text-xs text-gray-400 mt-1">PNG, JPG up to 2MB</p>
                      {docName && (
                        <p className="text-xs text-gray-600 mt-2 font-medium">{docName}</p>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => setDocName(e.target.files?.[0]?.name || '')}
                      />
                    </label>

                    <button
                      onClick={handleIdentity}
                      className="mt-6 w-full h-12 rounded-xl bg-primary-500 text-white text-sm font-medium hover:bg-primary-600 transition-colors cursor-pointer"
                    >
                      Submit for verification
                    </button>
                  </>
                )}
              </div>
            )}

            {/* STEP 3 — Biometric */}
            {step === 2 && (
              <div className="max-w-md">
                <h2 className="text-lg font-semibold text-gray-850">Biometric Liveness Verification</h2>
                <p className="text-sm text-gray-500 mt-1 mb-6">
                  Ensure you are in good lighting. Look directly into the camera frame.
                </p>

                <div className="flex flex-col items-center">
                  <div className="relative w-56 h-64 rounded-[50%] overflow-hidden border-4 border-green-400/70 bg-gray-900 flex items-center justify-center">
                    {!cameraError ? (
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center px-4">
                        <p className="text-xs text-gray-300">
                          Camera unavailable. Upload a photo instead.
                        </p>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mt-3">Position your face inside the oval</p>

                  {!cameraError ? (
                    <button
                      onClick={handleTakeShot}
                      disabled={capturing}
                      className="mt-6 w-full h-12 rounded-xl bg-primary-500 text-white text-sm font-medium hover:bg-primary-600 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {capturing ? 'Verifying…' : 'Take shot'}
                    </button>
                  ) : (
                    <label className="mt-6 w-full h-12 rounded-xl bg-primary-500 text-white text-sm font-medium hover:bg-primary-600 transition-colors cursor-pointer flex items-center justify-center">
                      {capturing ? 'Verifying…' : 'Upload a photo'}
                      <input
                        type="file"
                        accept="image/*"
                        capture="user"
                        className="hidden"
                        onChange={handleFallbackUpload}
                      />
                    </label>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Identity Approved modal */}
      {approved && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center px-4">
          <div className="w-full max-w-sm bg-white rounded-2xl p-8 text-center shadow-xl">
            <div className="flex justify-center mb-5">
              <div className="w-16 h-16 rounded-full bg-gradient-to-b from-[#1e3a5f] to-[#2f80ed] flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9 text-white" />
              </div>
            </div>
            <h3 className="text-lg font-semibold text-gray-850">Identity Approved</h3>
            <p className="text-sm text-gray-500 mt-2">
              Your {ngMethod} and liveness check have been authenticated by the provider.
            </p>
            <button
              onClick={() => router.push('/onboarding/salary-account')}
              className="mt-6 w-full h-12 rounded-xl bg-primary-500 text-white text-sm font-medium hover:bg-primary-600 transition-colors cursor-pointer"
            >
              Continue to Setup Checklist
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
