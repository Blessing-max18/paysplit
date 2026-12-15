import { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import {
  mockUser, mockAuthResponse, mockDashboard, mockWallets,
  mockBeneficiaries, mockBanks, mockRules, mockTransactions,
  mockSplitExecution, mockKycStatus, mockSalaryAccount,
  mockNotifications,
} from './mock-data';
import type { PaginatedResponse } from '@/types/api';

function response(data: unknown, status = 200): AxiosResponse {
  return {
    data,
    status,
    statusText: 'OK',
    headers: {},
    config: {} as InternalAxiosRequestConfig,
  };
}

function delay(ms = 300): Promise<void> {
  return new Promise((r) => setTimeout(r, ms + Math.random() * 200));
}

export async function handleMockRequest(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  const { url = '', method = 'get' } = config;
  const path = url.replace(/^.*\/api\/v1/, '');

  await delay();

  // Auth
  if (path === '/auth/login' && method === 'post')
    return response(mockAuthResponse);

  if (path === '/auth/signup' && method === 'post')
    return response({ message: 'Account created. Please verify your email.' });

  if (path === '/auth/refresh' && method === 'post')
    return response(mockAuthResponse);

  if (path === '/auth/logout' && method === 'post')
    return response({ message: 'Logged out' });

  if (path.startsWith('/auth/verify-email'))
    return response({ message: 'Email verified' });

  if (path === '/auth/resend-verification' && method === 'post')
    return response({ message: 'Verification email sent' });

  if (path === '/auth/forgot-password' && method === 'post')
    return response({ message: 'Reset link sent' });

  if (path === '/auth/reset-password' && method === 'post')
    return response({ message: 'Password reset' });

  if (path === '/auth/change-password' && method === 'post')
    return response({ message: 'Password changed' });

  // Users
  if (path === '/users/me' && method === 'get')
    return response(mockUser);

  if (path === '/users/me' && method === 'patch')
    return response({ ...mockUser, ...JSON.parse(config.data || '{}') });

  if (path === '/users/me/salary-day' && method === 'put')
    return response({ message: 'Salary day updated' });

  // KYC
  if (path === '/kyc/start' && method === 'post')
    return response({ message: 'KYC started', status: 'pending' });

  if (path === '/kyc/selfie' && method === 'post')
    return response({ message: 'Selfie submitted', status: 'pending' });

  if (path === '/kyc/status' && method === 'get')
    return response(mockKycStatus);

  // Accounts
  if (path === '/accounts/salary' && method === 'post')
    return response(mockSalaryAccount);

  if (path === '/accounts/salary' && method === 'get')
    return response(mockSalaryAccount);

  // Dashboard
  if (path === '/dashboard' && method === 'get')
    return response(mockDashboard);

  // Wallets
  if (path === '/wallets' && method === 'get')
    return response(mockWallets);

  if (path === '/wallets' && method === 'post') {
    const body = JSON.parse(config.data || '{}');
    const newWallet = { id: `wal_${Date.now()}`, balanceKobo: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), ...body };
    return response(newWallet);
  }

  if (path.match(/^\/wallets\/[\w-]+$/) && method === 'get') {
    const id = path.split('/').pop()!;
    const wallet = mockWallets.find((w) => w.id === id) || { ...mockWallets[0], id };
    return response(wallet);
  }

  if (path.match(/^\/wallets\/[\w-]+$/) && method === 'patch') {
    const id = path.split('/').pop()!;
    const wallet = mockWallets.find((w) => w.id === id) || mockWallets[0];
    return response({ ...wallet, ...JSON.parse(config.data || '{}') });
  }

  if (path.match(/^\/wallets\/[\w-]+$/) && method === 'delete')
    return response({ message: 'Wallet deleted' });

  if (path.match(/^\/wallets\/[\w-]+\/move-to-salary$/) && method === 'post')
    return response({ message: 'Funds moved to salary account' });

  // Beneficiaries
  if (path === '/beneficiaries/banks' && method === 'get')
    return response(mockBanks);

  if (path === '/beneficiaries' && method === 'get')
    return response(mockBeneficiaries);

  if (path === '/beneficiaries' && method === 'post') {
    const body = JSON.parse(config.data || '{}');
    return response({ id: `ben_${Date.now()}`, accountName: 'Mock Account Name', bankName: 'Mock Bank', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), ...body });
  }

  if (path.match(/^\/beneficiaries\/[\w-]+$/) && method === 'get') {
    const id = path.split('/').pop()!;
    const ben = mockBeneficiaries.find((b) => b.id === id) || { ...mockBeneficiaries[0], id };
    return response(ben);
  }

  if (path.match(/^\/beneficiaries\/[\w-]+$/) && method === 'delete')
    return response({ message: 'Beneficiary removed' });

  // Rules
  if (path === '/rules' && method === 'get')
    return response(mockRules);

  if (path === '/rules' && method === 'post') {
    const body = JSON.parse(config.data || '{}');
    return response({ id: `rul_${Date.now()}`, status: 'active', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), ...body });
  }

  if (path.match(/^\/rules\/[\w-]+$/) && method === 'get') {
    const id = path.split('/').pop()!;
    const rule = mockRules.find((r) => r.id === id) || { ...mockRules[0], id };
    return response(rule);
  }

  if (path.match(/^\/rules\/[\w-]+$/) && method === 'patch') {
    const id = path.split('/').pop()!;
    const rule = mockRules.find((r) => r.id === id) || mockRules[0];
    return response({ ...rule, ...JSON.parse(config.data || '{}') });
  }

  if (path.match(/^\/rules\/[\w-]+$/) && method === 'delete')
    return response({ message: 'Rule deleted' });

  if (path.match(/^\/rules\/[\w-]+\/activate$/) && method === 'patch') {
    const id = path.split('/')[2];
    const rule = mockRules.find((r) => r.id === id) || mockRules[0];
    return response({ ...rule, status: 'active' });
  }

  if (path.match(/^\/rules\/[\w-]+\/pause$/) && method === 'patch') {
    const id = path.split('/')[2];
    const rule = mockRules.find((r) => r.id === id) || mockRules[0];
    return response({ ...rule, status: 'paused' });
  }

  // Splits
  if (path === '/splits' && method === 'get')
    return response([mockSplitExecution]);

  if (path === '/splits/preview' && method === 'get')
    return response(mockSplitExecution);

  if (path === '/splits/run' && method === 'post')
    return response(mockSplitExecution);

  if (path.match(/^\/splits\/[\w-]+$/) && method === 'get')
    return response(mockSplitExecution);

  // Transactions
  if (path.startsWith('/transactions/statements'))
    return response(new Blob(['Reference,Amount,Date\nPAY-001,50000,2026-12-01'], { type: 'text/csv' }));

  if (path.match(/^\/transactions\/[\w-]+\/receipt/))
    return response(new Blob(['%PDF mock receipt'], { type: 'application/pdf' }));

  if (path.match(/^\/transactions\/[\w-]+$/) && method === 'get') {
    const id = path.split('/').pop()!;
    const tx = mockTransactions.find((t) => t.id === id) || { ...mockTransactions[0], id };
    return response(tx);
  }

  if (path.startsWith('/transactions') && method === 'get')
    return response({ data: mockTransactions, hasMore: false, total: mockTransactions.length } as PaginatedResponse<unknown>);

  // Notifications
  if (path === '/notifications/unread-count' && method === 'get')
    return response({ count: 1 });

  if (path.startsWith('/notifications') && method === 'get')
    return response({ data: mockNotifications, hasMore: false });

  if (path.match(/^\/notifications\/[\w-]+\/read$/) && method === 'patch')
    return response({ message: 'Marked as read' });

  // Fallback
  console.warn(`[Mock API] Unhandled: ${method?.toUpperCase()} ${path}`);
  return response({ message: 'Not found' }, 404);
}
