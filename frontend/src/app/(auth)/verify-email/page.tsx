'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useVerifyEmail } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle } from 'lucide-react';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');
  const verifyEmail = useVerifyEmail();
  const [otp, setOtp] = useState(['', '', '', '', '', '']);

  useEffect(() => {
    if (token) {
      verifyEmail.mutate(token);
    }
  }, [token]);

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    if (value && index < 5) {
      const next = document.getElementById(`otp-${index + 1}`);
      next?.focus();
    }
  };

  const handleResend = async () => {
    const email = searchParams.get('email');
    if (!email) {
      toast.error('No email address found. Please sign up again.');
      return;
    }
    try {
      await api.post('/auth/resend-verification', { email });
      toast.success('Verification email resent');
    } catch {
      toast.error('Failed to resend verification email');
    }
  };

  if (token && verifyEmail.isSuccess) {
    return (
      <div className="bg-white rounded-2xl p-8 shadow-xl text-center">
        <CheckCircle className="w-16 h-16 text-success mx-auto mb-4" />
        <h1 className="text-xl font-semibold text-gray-850 mb-2">Email Verified!</h1>
        <p className="text-sm text-gray-500 mb-6">Your email has been verified successfully.</p>
        <Button onClick={() => router.push('/login')} className="w-full">
          Continue to Login
        </Button>
      </div>
    );
  }

  if (token && verifyEmail.isError) {
    return (
      <div className="bg-white rounded-2xl p-8 shadow-xl text-center">
        <XCircle className="w-16 h-16 text-danger mx-auto mb-4" />
        <h1 className="text-xl font-semibold text-gray-850 mb-2">Verification Failed</h1>
        <p className="text-sm text-gray-500 mb-6">The verification link may have expired.</p>
        <Button onClick={handleResend} variant="outline" className="w-full">
          Resend Verification Email
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-8 shadow-2xl shadow-black/20 relative">
      {/* Close button */}
      <button
        onClick={() => router.push('/')}
        className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
      >
        <XCircle className="w-4 h-4" />
      </button>

      <div className="text-center">
        {/* Logo */}
        <div className="w-14 h-14 bg-primary-500 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-primary-500/30">
          <svg width="22" height="22" viewBox="0 0 16 16" fill="none">
            <path d="M8 2L14 8L8 14L2 8L8 2Z" fill="white" />
          </svg>
        </div>

        <h1 className="text-xl font-semibold text-gray-850 mb-1">Please check your email</h1>
        <p className="text-sm text-muted mb-6">
          We&apos;ve sent a verification code to your email. Enter the 6-digit code below to continue.
        </p>

        <div className="flex justify-center gap-3 mb-4">
          {otp.map((digit, i) => (
            <input
              key={i}
              id={`otp-${i}`}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleOtpChange(i, e.target.value)}
              className="w-12 h-14 text-center text-xl font-semibold border border-gray-200 rounded-xl focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
            />
          ))}
        </div>

        <p className="text-sm text-gray-500 mb-6">
          Didn&apos;t get a code?{' '}
          <button onClick={handleResend} className="text-primary-500 hover:text-primary-600 font-medium cursor-pointer">
            Click to resend
          </button>
        </p>

        <Button
          onClick={() => {
            const code = otp.join('');
            if (code.length === 6) {
              verifyEmail.mutate(code, {
                onSuccess: () => {
                  toast.success('Email verified! Please log in to continue.');
                  router.push('/login');
                },
                onError: (error: any) => {
                  toast.error(error.response?.data?.message || 'Verification failed. Please try again.');
                },
              });
            }
          }}
          className="w-full"
          size="lg"
          loading={verifyEmail.isPending}
        >
          Confirm
        </Button>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <div className="bg-white rounded-2xl p-8 shadow-xl text-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full mx-auto" />
      </div>
    }>
      <VerifyEmailContent />
    </Suspense>
  );
}
