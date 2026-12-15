import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { SalaryAccount } from '@/types/api';
import { toast } from 'sonner';

export function useSalaryAccount() {
  return useQuery({
    queryKey: ['salary-account'],
    queryFn: async () => {
      const res = await api.get<SalaryAccount>('/salary-account');
      return res.data;
    },
  });
}

export function useProvisionAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await api.post<SalaryAccount>('/salary-account');
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['salary-account'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Salary account provisioned');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to provision account');
    },
  });
}
