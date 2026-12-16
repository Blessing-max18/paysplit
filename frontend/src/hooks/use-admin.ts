import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';

export function useAdminStats() {
  return useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: async () => {
      const res = await api.get('/admin/stats');
      return res.data;
    },
  });
}

export function useAdminUsers(params: { q?: string; cursor?: string } = {}) {
  return useQuery({
    queryKey: ['admin', 'users', params],
    queryFn: async () => {
      const searchParams = new URLSearchParams();
      if (params.q) searchParams.append('q', params.q);
      if (params.cursor) searchParams.append('cursor', params.cursor);
      const res = await api.get(`/admin/users?${searchParams}`);
      return res.data;
    },
  });
}

export function useAdminUser(id: string) {
  return useQuery({
    queryKey: ['admin', 'users', id],
    queryFn: async () => {
      const res = await api.get(`/admin/users/${id}`);
      return res.data;
    },
    enabled: !!id,
  });
}

export function useAdminSalaryPayments(params: {
  userId?: string;
  isTest?: boolean;
  from?: string;
  to?: string;
  cursor?: string;
} = {}) {
  return useQuery({
    queryKey: ['admin', 'salary-payments', params],
    queryFn: async () => {
      const searchParams = new URLSearchParams();
      if (params.userId) searchParams.append('userId', params.userId);
      if (params.isTest !== undefined) searchParams.append('isTest', String(params.isTest));
      if (params.from) searchParams.append('from', params.from);
      if (params.to) searchParams.append('to', params.to);
      if (params.cursor) searchParams.append('cursor', params.cursor);
      const res = await api.get(`/admin/salary-payments?${searchParams}`);
      return res.data;
    },
  });
}

export function useAdminCreatePayIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { userId: string; amountKobo: number }) => {
      const res = await api.post('/admin/pay-ins', data, {
        headers: { 'Idempotency-Key': uuidv4() },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('Pay-in created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create pay-in');
    },
  });
}

export function useAdminPayIns(cursor?: string) {
  return useQuery({
    queryKey: ['admin', 'pay-ins', cursor],
    queryFn: async () => {
      const params = cursor ? `?cursor=${cursor}` : '';
      const res = await api.get(`/admin/pay-ins${params}`);
      return res.data;
    },
  });
}

export type AdminAccount = {
  id: string;
  email: string;
  name: string;
  createdAt: string;
};

export function useAdmins() {
  return useQuery({
    queryKey: ['admin', 'admins'],
    queryFn: async () => {
      const res = await api.get<AdminAccount[]>('/admin/admins');
      return res.data;
    },
  });
}

export function useGrantAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (email: string) => {
      const res = await api.post('/admin/admins', { email });
      return res.data as AdminAccount;
    },
    onSuccess: (admin) => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success(`${admin.name} can now sign in as an administrator`);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Could not grant administrator access');
    },
  });
}

export function useRevokeAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/admin/admins/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('Administrator access removed');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Could not remove administrator access');
    },
  });
}
