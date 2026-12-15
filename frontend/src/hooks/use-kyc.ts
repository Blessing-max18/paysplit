import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { KycStatus } from '@/types/api';
import { toast } from 'sonner';

export function useKycStatus() {
  return useQuery({
    queryKey: ['kyc', 'status'],
    queryFn: async () => {
      const res = await api.get<KycStatus>('/kyc/status');
      return res.data;
    },
  });
}

export function useSubmitIdentity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      idType: 'BVN' | 'NIN';
      idNumber: string;
      firstName: string;
      lastName: string;
      dateOfBirth: string;
    }) => {
      const res = await api.post('/kyc/identity', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kyc'] });
      queryClient.invalidateQueries({ queryKey: ['user', 'me'] });
      toast.success('Identity submitted for verification');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to submit identity');
    },
  });
}

export function useSubmitSelfie() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { idNumber: string; selfieImage: string }) => {
      const res = await api.post('/kyc/selfie', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kyc'] });
      queryClient.invalidateQueries({ queryKey: ['user', 'me'] });
      toast.success('Selfie submitted for verification');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to submit selfie');
    },
  });
}
