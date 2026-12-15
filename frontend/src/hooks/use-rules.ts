import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { SplitRule } from '@/types/api';
import { toast } from 'sonner';

export function useRules() {
  return useQuery({
    queryKey: ['rules'],
    queryFn: async () => {
      const res = await api.get<SplitRule[]>('/rules');
      return res.data;
    },
  });
}

export function useRule(id: string) {
  return useQuery({
    queryKey: ['rules', id],
    queryFn: async () => {
      const res = await api.get<SplitRule>(`/rules/${id}`);
      return res.data;
    },
    enabled: !!id,
  });
}

export function useCreateRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      name: string;
      destinationType: 'WALLET' | 'BENEFICIARY';
      destinationId: string;
      method: 'FIXED' | 'PERCENT';
      amountKobo?: number;
      percentage?: number;
      priority: number;
    }) => {
      const res = await api.post<SplitRule>('/rules', data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rules'] });
      toast.success('Split rule created');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create rule');
    },
  });
}

export function useUpdateRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: string } & Partial<{
      name: string;
      method: 'FIXED' | 'PERCENT';
      amountKobo: number;
      percentage: number;
      priority: number;
    }>) => {
      const res = await api.patch<SplitRule>(`/rules/${id}`, data);
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['rules'] });
      queryClient.invalidateQueries({ queryKey: ['rules', data.id] });
      toast.success('Rule updated');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update rule');
    },
  });
}

export function useDeleteRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/rules/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rules'] });
      toast.success('Rule deleted');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete rule');
    },
  });
}

export function useActivateRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.post<SplitRule>(`/rules/${id}/activate`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rules'] });
      toast.success('Rule activated');
    },
  });
}

export function usePauseRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.post<SplitRule>(`/rules/${id}/pause`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rules'] });
      toast.success('Rule paused');
    },
  });
}
