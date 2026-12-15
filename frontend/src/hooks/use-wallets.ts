import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { Wallet } from '@/types/api';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';

export function useWallets() {
  return useQuery({
    queryKey: ['wallets'],
    queryFn: async () => {
      const res = await api.get<Wallet[]>('/wallets');
      return res.data;
    },
  });
}

export function useWallet(id: string) {
  return useQuery({
    queryKey: ['wallets', id],
    queryFn: async () => {
      const res = await api.get<Wallet>(`/wallets/${id}`);
      return res.data;
    },
    enabled: !!id,
  });
}

export function useCreateWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      name: string;
      category:
        | 'SAVINGS'
        | 'EMERGENCY'
        | 'RENT'
        | 'BILLS'
        | 'EDUCATION'
        | 'TRAVEL'
        | 'INVESTMENT'
        | 'OTHER';
      targetKobo?: number;
    }) => {
      const res = await api.post<Wallet>('/wallets', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      toast.success('Wallet created');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create wallet');
    },
  });
}

export function useUpdateWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: string; name?: string; category?: string; targetKobo?: number }) => {
      const res = await api.patch<Wallet>(`/wallets/${id}`, data);
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      queryClient.invalidateQueries({ queryKey: ['wallets', data.id] });
      toast.success('Wallet updated');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update wallet');
    },
  });
}

export function useDeleteWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/wallets/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      toast.success('Wallet deleted');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete wallet');
    },
  });
}

export function useMoveToSalary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ walletId, amountKobo }: { walletId: string; amountKobo: number }) => {
      const res = await api.post(`/wallets/${walletId}/move-to-salary`, { amountKobo }, {
        headers: { 'Idempotency-Key': uuidv4() },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Funds moved to salary account');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to move funds');
    },
  });
}
