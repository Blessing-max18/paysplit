import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';

interface CursorParams {
  take?: number;
  cursor?: string;
}

export type TransactionRow = {
  id: string;
  reference: string;
  description: string;
  category: string;
  direction: 'CREDIT' | 'DEBIT';
  amountKobo: number;
  status: string;
  reason: string | null;
  createdAt: string;
};

export type TransactionPage = {
  items: TransactionRow[];
  total: number;
  page: number;
  pageSize: number;
};

/** The merged money-in / money-out feed, one page at a time. */
export function useTransactions(params: { page?: number; take?: number; q?: string } = {}) {
  return useQuery({
    queryKey: ['transactions', 'feed', params],
    queryFn: async () => {
      const search = new URLSearchParams();
      if (params.page) search.append('page', String(params.page));
      if (params.take) search.append('take', String(params.take));
      if (params.q) search.append('q', params.q);
      const res = await api.get<TransactionPage>(`/transactions?${search}`);
      return res.data;
    },
    placeholderData: (previous) => previous,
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
