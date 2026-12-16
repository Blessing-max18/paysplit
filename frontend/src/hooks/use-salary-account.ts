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

// `silent` is for callers that treat provisioning as best-effort and report the
// outcome themselves — the setup wizard continues either way, so the hook's own
// red error toast would overstate what went wrong.
export function useProvisionAccount(options?: { silent?: boolean }) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await api.post<SalaryAccount>('/salary-account');
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['salary-account'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      if (!options?.silent) toast.success('Salary account provisioned');
    },
    onError: (error: any) => {
      if (options?.silent) return;
      toast.error(error.response?.data?.message || 'Failed to provision account');
    },
  });
}
