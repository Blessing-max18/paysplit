import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import type { AuthResponse, User } from '@/types/api';
import { toast } from 'sonner';

export function useLogin() {
  const { setTokens } = useAuthStore();
  return useMutation({
    mutationFn: async (data: { email: string; password: string }) => {
      const res = await api.post<AuthResponse>('/auth/login', data);
      return res.data;
    },
    onSuccess: (data) => {
      setTokens(data.accessToken, data.refreshToken);
      const stored = JSON.parse(localStorage.getItem('paysplit-auth') || '{}');
      stored.state = {
        ...stored.state,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        isAuthenticated: true,
      };
      localStorage.setItem('paysplit-auth', JSON.stringify(stored));
      toast.success('Logged in successfully');
      window.location.href = '/dashboard';
    },
    onError: (error: any) => {
      const msg = error.response?.data?.message;
      if (error.code === 'ERR_NETWORK') {
        toast.error('Network error — please check your connection');
      } else {
        toast.error(msg || 'Login failed');
      }
    },
  });
}

export function useSignup() {
  return useMutation({
    mutationFn: async (data: {
      firstName: string;
      lastName: string;
      email: string;
      password: string;
      confirmPassword: string;
    }) => {
      const res = await api.post('/auth/signup', data);
      return res.data;
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Signup failed');
    },
  });
}

export function useVerifyEmail() {
  return useMutation({
    mutationFn: async (tokenOrCode: string) => {
      if (tokenOrCode.length === 6 && /^\d+$/.test(tokenOrCode)) {
        const res = await api.post('/auth/verify-email', { code: tokenOrCode });
        return res.data;
      }
      const res = await api.get(`/auth/verify-email?token=${tokenOrCode}`);
      return res.data;
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: async (email: string) => {
      const res = await api.post('/auth/forgot-password', { email });
      return res.data;
    },
    onSuccess: () => {
      toast.success('Password reset email sent');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to send reset email');
    },
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async (data: { token: string; password: string; confirmPassword: string }) => {
      const res = await api.post('/auth/reset-password', data);
      return res.data;
    },
    onSuccess: () => {
      toast.success('Password reset successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to reset password');
    },
  });
}

export function useCurrentUser() {
  const { isAuthenticated, setUser } = useAuthStore();
  return useQuery({
    queryKey: ['user', 'me'],
    queryFn: async () => {
      const res = await api.get<User>('/auth/me');
      setUser(res.data);
      return res.data;
    },
    enabled: isAuthenticated,
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      firstName?: string;
      lastName?: string;
      phone?: string;
      country?: string;
      salaryDay?: number;
    }) => {
      const res = await api.patch('/auth/me', data);
      return res.data;
    },
    onSuccess: (data) => {
      useAuthStore.getState().setUser(data);
      queryClient.invalidateQueries({ queryKey: ['user', 'me'] });
      toast.success('Profile updated');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (data: { currentPassword: string; newPassword: string }) => {
      const res = await api.post('/auth/change-password', data);
      return res.data;
    },
    onSuccess: () => {
      toast.success('Password changed successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to change password');
    },
  });
}

export function useResendVerification() {
  return useMutation({
    mutationFn: async (email: string) => {
      const res = await api.post('/auth/resend-verification', { email });
      return res.data;
    },
    onSuccess: () => {
      toast.success('Verification email sent');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to resend verification');
    },
  });
}

export function useLogout() {
  const { logout, refreshToken } = useAuthStore();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (refreshToken) {
        await api.post('/auth/logout', { refreshToken }).catch(() => {});
      }
    },
    onSettled: () => {
      logout();
      queryClient.clear();
    },
  });
}
