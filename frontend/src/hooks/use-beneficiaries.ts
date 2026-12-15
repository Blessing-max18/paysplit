import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { Bank, Beneficiary } from '@/types/api';
import { toast } from 'sonner';


export function useBeneficiaries() {
  return useQuery({
    queryKey: ['beneficiaries'],
    queryFn: async () => {
      const res = await api.get<Beneficiary[]>('/beneficiaries');
      return res.data;
    },
  });
}

export function useBeneficiary(id: string) {
  return useQuery({
    queryKey: ['beneficiaries', id],
    queryFn: async () => {
      const res = await api.get<Beneficiary>(`/beneficiaries/${id}`);
      return res.data;
    },
    enabled: !!id,
  });
}

export function useBanks() {
  return useQuery({
    queryKey: ['banks'],
    queryFn: async () => {
      const res = await api.get<Bank[]>('/beneficiaries/banks');
      return res.data;
    },
  });
}

export function useResolveBankAccount() {
  return useMutation({
    mutationFn: async (data: { bankCode: string; accountNumber: string }) => {
      const res = await api.post('/beneficiaries/resolve', data);
      return res.data;
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to resolve account');
    },
  });
}

export function useCreateBeneficiary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      name: string;
      category: 'FAMILY' | 'PERSONAL' | 'RENT' | 'UTILITIES' | 'EDUCATION' | 'BILLS' | 'OTHER';
      bankCode: string;
      accountNumber: string;
      narration?: string;
    }) => {
      const res = await api.post<Beneficiary>('/beneficiaries', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['beneficiaries'] });
      toast.success('Beneficiary added');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to add beneficiary');
    },
  });
}

export function useUpdateBeneficiary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: string; name?: string; category?: string; narration?: string }) => {
      const res = await api.patch<Beneficiary>(`/beneficiaries/${id}`, data);
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['beneficiaries'] });
      queryClient.invalidateQueries({ queryKey: ['beneficiaries', data.id] });
      toast.success('Beneficiary updated');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update beneficiary');
    },
  });
}

export function useDeleteBeneficiary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/beneficiaries/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['beneficiaries'] });
      toast.success('Beneficiary removed');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to remove beneficiary');
    },
  });
}
