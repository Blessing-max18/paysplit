import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';

interface CursorParams {
  take?: number;
  cursor?: string;
}

interface TransactionFilters {
  type?: string;
  status?: string;
  from?: string;
  to?: string;
  q?: string;
  cursor?: string;
  take?: number;
}

export function useTransactions(filters: TransactionFilters = {}) {
  return useQuery({
    queryKey: ['transactions', filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.take) params.append('take', String(filters.take));
      if (filters.cursor) params.append('cursor', filters.cursor);
      const res = await api.get(`/transactions/transfers?${params}`);
      return res.data;
    },
  });
}

export function useTransaction(id: string) {
  return useQuery({
    queryKey: ['transactions', id],
    queryFn: async () => {
      const res = await api.get(`/transactions/transfers?take=50`);
      const transfers = res.data as any[];
      return transfers.find((t: any) => t.id === id) ?? null;
    },
    enabled: !!id,
  });
}

export function useSalaryPayments(params: CursorParams = {}) {
  return useQuery({
    queryKey: ['transactions', 'salary-payments', params],
    queryFn: async () => {
      const searchParams = new URLSearchParams();
      if (params.take) searchParams.append('take', String(params.take));
      if (params.cursor) searchParams.append('cursor', params.cursor);
      const res = await api.get(`/transactions/salary-payments?${searchParams}`);
      return res.data;
    },
  });
}

export function useTransfers(params: CursorParams = {}) {
  return useQuery({
    queryKey: ['transactions', 'transfers', params],
    queryFn: async () => {
      const searchParams = new URLSearchParams();
      if (params.take) searchParams.append('take', String(params.take));
      if (params.cursor) searchParams.append('cursor', params.cursor);
      const res = await api.get(`/transactions/transfers?${searchParams}`);
      return res.data;
    },
  });
}

export function useLedger(params: CursorParams = {}) {
  return useQuery({
    queryKey: ['transactions', 'ledger', params],
    queryFn: async () => {
      const searchParams = new URLSearchParams();
      if (params.take) searchParams.append('take', String(params.take));
      if (params.cursor) searchParams.append('cursor', params.cursor);
      const res = await api.get(`/transactions/ledger?${searchParams}`);
      return res.data;
    },
  });
}
