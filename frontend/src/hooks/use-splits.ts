import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { SplitExecution, SplitExecutionDetail, SplitPreview } from '@/types/api';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';

export function useSplits() {
  return useQuery({
    queryKey: ['splits'],
    queryFn: async () => {
      const res = await api.get<SplitExecution[]>('/splits');
      return res.data;
    },
  });
}

export function useSplit(id: string) {
  return useQuery({
    queryKey: ['splits', id],
    queryFn: async () => {
      // The detail endpoint carries the per-rule allocations; the list does not.
      const res = await api.get<SplitExecutionDetail>(`/splits/${id}`);
      return res.data;
    },
    enabled: !!id,
  });
}

export function useSplitPreview() {
  return useQuery({
    queryKey: ['splits', 'preview'],
    queryFn: async () => {
      const res = await api.get<SplitPreview>('/splits/preview');
      return res.data;
    },
  });
}

export function useRunSplit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await api.post<SplitExecution>('/splits/run', {}, {
        headers: { 'Idempotency-Key': uuidv4() },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['splits'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      toast.success('Split executed successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Split execution failed');
    },
  });
}
