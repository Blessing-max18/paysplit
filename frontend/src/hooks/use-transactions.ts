import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { Transaction, PaginatedResponse } from '@/types/api';

interface TransactionFilters {
  type?: string;
  status?: string;
  from?: string;
  to?: string;
  q?: string;
  cursor?: string;
}

export function useTransactions(filters: TransactionFilters = {}) {
  return useQuery({
    queryKey: ['transactions', filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
      const res = await api.get<PaginatedResponse<Transaction>>(`/transactions?${params}`);
      return res.data;
    },
  });
}

export function useTransaction(id: string) {
  return useQuery({
    queryKey: ['transactions', id],
    queryFn: async () => {
      const res = await api.get<Transaction>(`/transactions/${id}`);
      return res.data;
    },
    enabled: !!id,
  });
}
