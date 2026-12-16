'use client';

import { useWallets, useCreateWallet } from '@/hooks/use-wallets';
import { useBeneficiaries, useBanks, useCreateBeneficiary, useResolveBankAccount } from '@/hooks/use-beneficiaries';
import { useTransactions } from '@/hooks/use-transactions';
import { Pagination } from '@/components/ui/pagination';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { MoneyInput } from '@/components/ui/money-input';
import { Select } from '@/components/ui/select';
import { formatNaira, formatDate, formatDateShort } from '@/lib/format';
import { Plus, ChevronRight, Search, ArrowUpRight, ArrowDownLeft, ArrowRight, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useRouter } from 'next/navigation';

const walletGradients = [
  { card: 'bg-gradient-to-br from-blue-50 to-blue-100/50', icon: 'bg-blue-500' },
  { card: 'bg-gradient-to-br from-green-50 to-emerald-100/50', icon: 'bg-orange-500' },
  { card: 'bg-gradient-to-br from-purple-50 to-violet-100/50', icon: 'bg-purple-500' },
];

const categories = [
  { value: 'SAVINGS', label: 'Savings' },
  { value: 'EMERGENCY', label: 'Emergency' },
  { value: 'RENT', label: 'Rent' },
  { value: 'BILLS', label: 'Bills' },
  { value: 'EDUCATION', label: 'Education' },
  { value: 'TRAVEL', label: 'Travel' },
  { value: 'INVESTMENT', label: 'Investment' },
  { value: 'OTHER', label: 'Other' },
];

const beneficiaryCategories = [
  { value: 'FAMILY', label: 'Family' },
  { value: 'PERSONAL', label: 'Personal' },
  { value: 'RENT', label: 'Rent' },
  { value: 'UTILITIES', label: 'Utilities' },
  { value: 'EDUCATION', label: 'Education' },
  { value: 'BILLS', label: 'Bills' },
  { value: 'OTHER', label: 'Other' },
];

const accentColors = [
  { value: 'blue', label: 'Blue', dot: 'bg-blue-500' },
  { value: 'green', label: 'Green', dot: 'bg-green-500' },
  { value: 'purple', label: 'Purple', dot: 'bg-purple-500' },
  { value: 'orange', label: 'Orange', dot: 'bg-orange-500' },
  { value: 'red', label: 'Red', dot: 'bg-red-500' },
];

const ACTIVITY_PAGE_SIZE = 5;

/** The Badge component keys off lowercase words, the API speaks enum values. */
function badgeStatus(status: string) {
  if (status === 'SUCCESS' || status === 'SUCCESSFUL') return 'success';
  if (status === 'FAILED') return 'failed';
  return 'pending';
}

export default function WalletsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'wallets' | 'beneficiary'>('wallets');
  const [activityFilter, setActivityFilter] = useState<'all' | 'in' | 'out'>('all');
  const [page, setPage] = useState(1);
  const [showCreateWallet, setShowCreateWallet] = useState(false);
  const [showAddBeneficiary, setShowAddBeneficiary] = useState(false);
  const [noTarget, setNoTarget] = useState(false);
  const [resolvedName, setResolvedName] = useState('');

  const { data: wallets, isLoading: walletsLoading } = useWallets();
  const { data: beneficiaries, isLoading: beneficiariesLoading } = useBeneficiaries();
  const { data: transactions } = useTransactions({ page, take: ACTIVITY_PAGE_SIZE });
  const activity = transactions?.items ?? [];
  const { data: banks } = useBanks();
  const createWallet = useCreateWallet();
  const createBeneficiary = useCreateBeneficiary();
  const resolve = useResolveBankAccount();

  const walletForm = useForm({ defaultValues: { name: '', category: 'EMERGENCY', targetAmount: '', accentColor: 'green' } });
  const beneficiaryForm = useForm({ defaultValues: { bankCode: '', accountNumber: '', category: 'FAMILY', narration: '' } });

  const handleCreateWallet = walletForm.handleSubmit((data) => {
    createWallet.mutate({
      name: data.name,
      category: data.category as 'SAVINGS' | 'BILLS' | 'INVESTMENT' | 'EMERGENCY' | 'OTHER',
      targetKobo: noTarget ? undefined : Math.round(parseFloat(data.targetAmount || '0') * 100),
    }, {
      onSuccess: () => {
        setShowCreateWallet(false);
        walletForm.reset();
      },
    });
  });

  const handleCreateBeneficiary = beneficiaryForm.handleSubmit((data) => {
    createBeneficiary.mutate({
      name: resolvedName || 'Beneficiary',
      category: data.category as 'FAMILY' | 'PERSONAL' | 'RENT' | 'UTILITIES' | 'EDUCATION' | 'BILLS' | 'OTHER',
      bankCode: data.bankCode,
      accountNumber: data.accountNumber,
      narration: data.narration || undefined,
    }, {
      onSuccess: () => {
        setShowAddBeneficiary(false);
        beneficiaryForm.reset();
        setResolvedName('');
      },
    });
  });

  const handleAccountLookup = (accountNumber: string) => {
    const bankCode = beneficiaryForm.getValues('bankCode');
    if (accountNumber.length === 10 && bankCode) {
      resolve.mutate(
        { bankCode, accountNumber },
        { onSuccess: (data: any) => setResolvedName(data.accountName || '') }
      );
    } else {
      setResolvedName('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-850">Destinations</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            <Link href="/dashboard" className="text-primary-500 hover:text-primary-600">Dashboard</Link>
            {' / '}
            <span className="text-gray-500">Destinations</span>
          </p>
        </div>
      </div>

      {/* Tabs + Create button row */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
          <button
            onClick={() => setTab('wallets')}
            className={`px-5 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
              tab === 'wallets' ? 'bg-white text-gray-850 shadow-sm' : 'text-gray-500'
            }`}
          >
            Wallets
          </button>
          <button
            onClick={() => setTab('beneficiary')}
            className={`px-5 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
              tab === 'beneficiary' ? 'bg-white text-gray-850 shadow-sm' : 'text-gray-500'
            }`}
          >
            Beneficiary
          </button>
        </div>
        <Button onClick={() => tab === 'wallets' ? setShowCreateWallet(true) : setShowAddBeneficiary(true)}>
          <Plus className="w-4 h-4 mr-1" />
          {tab === 'wallets' ? 'Create Wallet' : 'Add Beneficiary'}
        </Button>
      </div>

      {tab === 'wallets' && (
        <>
          {walletsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-48 bg-gray-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : wallets?.length ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {wallets.map((wallet, i) => {
                const style = walletGradients[i % walletGradients.length];
                // No target used to fall back to ₦1,500,000, so every wallet
                // without one displayed a goal nobody had set, and a progress
                // percentage measured against it.
                const targetKobo = wallet.targetKobo || 0;
                const percent = targetKobo > 0
                  ? Math.min(100, Math.round((wallet.balanceKobo / targetKobo) * 100))
                  : 0;
                return (
                  <div key={wallet.id} className={`${style.card} rounded-2xl p-5 border border-gray-100`}>
                    <div className="flex items-start justify-between mb-5">
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 ${style.icon} rounded-xl flex items-center justify-center`}>
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
                            <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
                            <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-850">{wallet.name}</p>
                          <p className="text-xs text-gray-500">{wallet.category}</p>
                        </div>
                      </div>
                      <p className="text-xl font-bold text-gray-850 font-mono">
                        {formatNaira(wallet.balanceKobo)}
                      </p>
                    </div>
                    <div className="mb-4">
                      <div className="flex justify-between text-xs text-gray-500 mb-2">
                        <span>{targetKobo > 0 ? `Target: ${formatNaira(targetKobo)}` : 'No target set'}</span>
                        {targetKobo > 0 && <span className="font-semibold text-gray-700">{percent}%</span>}
                      </div>
                      <div className="h-2 bg-gray-200 rounded-full overflow-hidden relative">
                        <div className="h-full bg-gray-850 rounded-full relative" style={{ width: `${percent}%` }}>
                          <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-4 h-4 bg-gray-400 rounded-full border-2 border-white shadow" />
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-gray-200/60">
                      <span className="text-xs text-gray-500">Created: {formatDateShort(wallet.createdAt)}</span>
                      <Link href={`/wallets/${wallet.id}`} className="text-xs font-medium text-gray-700 hover:text-gray-850 flex items-center gap-1 transition-colors">
                        View wallet <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <Card className="text-center py-12">
              <p className="text-gray-500 mb-2">No wallets yet</p>
              <Button size="sm" onClick={() => setShowCreateWallet(true)}>Create your first wallet</Button>
            </Card>
          )}

          {/* Wallet Activity Table */}
          <Card padding={false}>
            <div className="p-6 pb-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-gray-850">All Wallet Activity</h2>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200">
                    <Search className="w-4 h-4 text-gray-400" />
                    <input type="text" placeholder="Search" className="text-sm outline-none w-28 bg-transparent" />
                  </div>
                  <div className="flex items-center rounded-lg border border-gray-200 overflow-hidden text-sm">
                    {([['all', 'All'], ['in', 'Money in'], ['out', 'Money out']] as const).map(([key, label]) => (
                      <button key={key} onClick={() => setActivityFilter(key as typeof activityFilter)}
                        className={`px-4 py-2 font-medium cursor-pointer transition-colors ${activityFilter === key ? 'bg-gray-100 text-gray-850' : 'text-gray-500 hover:bg-gray-50'}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-t border-gray-100">
                    <th className="text-left text-xs font-medium text-gray-500 px-6 py-3 w-8"><input type="checkbox" className="w-4 h-4 rounded border-gray-300" /></th>
                    <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Reference</th>
                    <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Destination</th>
                    <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Category</th>
                    <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Date</th>
                    <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Status</th>
                    <th className="text-right text-xs font-medium text-gray-500 px-4 py-3">Amount</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {activity.length ? activity.map((tx) => (
                    <tr key={tx.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                      <td className="px-6 py-3.5"><input type="checkbox" className="w-4 h-4 rounded border-gray-300" /></td>
                      <td className="px-4 py-3.5 text-sm text-gray-600 font-mono">{tx.reference}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center ${tx.direction === 'CREDIT' ? 'bg-green-50' : 'bg-blue-50'}`}>
                            {tx.direction === 'CREDIT' ? <ArrowDownLeft className="w-3.5 h-3.5 text-green-500" /> : <ArrowUpRight className="w-3.5 h-3.5 text-primary-500" />}
                          </div>
                          <span className="text-sm text-gray-850">{tx.description}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex px-2.5 py-0.5 rounded border border-gray-200 text-xs text-gray-600">{tx.category}</span>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-gray-500">{formatDate(tx.createdAt)}</td>
                      <td className="px-4 py-3.5"><Badge status={badgeStatus(tx.status)}>{tx.status}</Badge></td>
                      <td className={`px-4 py-3.5 text-right font-medium font-mono ${tx.direction === 'CREDIT' ? 'text-green-500' : 'text-red-500'}`}>
                        {tx.direction === 'CREDIT' ? '' : '-'}{formatNaira(tx.amountKobo)}
                      </td>
                      <td className="px-4 py-3.5">
                        {tx.direction === 'DEBIT' && (
                          <Link href={`/transactions/${tx.id}`}><ChevronRight className="w-4 h-4 text-gray-400" /></Link>
                        )}
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={8} className="px-6 py-12 text-center text-gray-500">No wallet activity yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination
              page={transactions?.page ?? page}
              pageSize={transactions?.pageSize ?? ACTIVITY_PAGE_SIZE}
              total={transactions?.total ?? 0}
              shown={activity.length}
              onPageChange={setPage}
              noun="activity entries"
            />
          </Card>
        </>
      )}

      {tab === 'beneficiary' && (
        <Card padding={false}>
          <div className="p-6 pb-4">
            <h2 className="text-base font-semibold text-gray-850">All Beneficiaries</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-t border-gray-100">
                  <th className="text-left text-xs font-medium text-gray-500 px-6 py-3 w-8"><input type="checkbox" className="w-4 h-4 rounded border-gray-300" /></th>
                  <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Recipient Name</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Bank Name</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Account Number</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Category</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {beneficiariesLoading ? (
                  <tr><td colSpan={6} className="px-6 py-12 text-center">
                    <div className="animate-spin w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full mx-auto" />
                  </td></tr>
                ) : beneficiaries?.length ? beneficiaries.map((b) => (
                  <tr key={b.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                    <td className="px-6 py-3.5"><input type="checkbox" className="w-4 h-4 rounded border-gray-300" /></td>
                    <td className="px-4 py-3.5 font-medium text-gray-850">{b.name}</td>
                    <td className="px-4 py-3.5 text-gray-600">{b.bankName}</td>
                    <td className="px-4 py-3.5 text-gray-600 font-mono">{b.accountNumberMasked}</td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex px-2.5 py-0.5 rounded border border-gray-200 text-xs text-gray-600">{b.category}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <Link href={`/beneficiaries/${b.id}`}><ChevronRight className="w-4 h-4 text-gray-400" /></Link>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-500">No beneficiaries yet</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create Wallet Modal */}
      {showCreateWallet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setShowCreateWallet(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-[520px] p-8 mx-4">
            <div className="flex items-center justify-between mb-6">
              <div />
              <h2 className="text-lg font-semibold text-gray-850">Create New Wallet</h2>
              <button onClick={() => setShowCreateWallet(false)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 cursor-pointer">
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleCreateWallet} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Wallet Name *"
                  placeholder="e.g Children school fees"
                  {...walletForm.register('name')}
                />
                <Select
                  label="Select Category"
                  options={categories}
                  {...walletForm.register('category')}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Controller
                  name="targetAmount"
                  control={walletForm.control}
                  render={({ field }) => (
                    <MoneyInput
                      label="Budget Target Amount (₦)"
                      placeholder="e.g 1,500,000"
                      disabled={noTarget}
                      value={field.value ?? ''}
                      onValueChange={field.onChange}
                    />
                  )}
                />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Accent Color</label>
                  <div className="relative">
                    <select
                      className="w-full h-11 px-3 pl-9 rounded-lg border border-gray-200 text-sm appearance-none bg-white"
                      {...walletForm.register('accentColor')}
                    >
                      {accentColors.map(c => (
                        <option key={c.value} value={c.value}>{c.label}</option>
                      ))}
                    </select>
                    <div className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full ${accentColors.find(c => c.value === walletForm.watch('accentColor'))?.dot || 'bg-green-500'}`} />
                    <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 rotate-90" />
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={noTarget}
                  onChange={(e) => setNoTarget(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300"
                />
                No Targeted Amount
              </label>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleCreateWallet();
                    router.push('/rules/new');
                  }}
                  className="flex-1 px-4 py-3 rounded-lg bg-primary-500 text-sm font-medium text-white hover:bg-primary-600 transition-colors cursor-pointer"
                >
                  Create Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Beneficiary Modal */}
      {showAddBeneficiary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setShowAddBeneficiary(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-[520px] p-8 mx-4">
            <div className="flex items-center justify-between mb-6">
              <div />
              <h2 className="text-lg font-semibold text-gray-850">Add Recipient/Beneficiary</h2>
              <button onClick={() => setShowAddBeneficiary(false)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 cursor-pointer">
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleCreateBeneficiary} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Bank Name *</label>
                <div className="relative">
                  <select
                    className="w-full h-11 px-3 rounded-lg border border-gray-200 text-sm appearance-none bg-white"
                    {...beneficiaryForm.register('bankCode')}
                  >
                    <option value="">e.g Access bank</option>
                    {banks?.map(b => (
                      <option key={b.code} value={b.code}>{b.name}</option>
                    ))}
                  </select>
                  <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 rotate-90" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Input
                    label="Account Number (10 Digits)"
                    placeholder="e.g 1234567898"
                    maxLength={10}
                    {...beneficiaryForm.register('accountNumber', {
                      onChange: (e) => handleAccountLookup(e.target.value),
                    })}
                  />
                  {resolvedName && (
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <span className="text-sm font-medium text-green-600">{resolvedName}</span>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <circle cx="8" cy="8" r="8" fill="#34C759" />
                        <path d="M5 8L7 10L11 6" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                  )}
                </div>
                <Select
                  label="Select Category"
                  options={beneficiaryCategories}
                  {...beneficiaryForm.register('category')}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Payment Narration / Reference Note (optional)
                </label>
                <textarea
                  placeholder="e.g., payment for rent"
                  rows={2}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm resize-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none transition-all"
                  {...beneficiaryForm.register('narration')}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 px-4 py-3 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleCreateBeneficiary();
                    router.push('/rules/new');
                  }}
                  className="flex-1 px-4 py-3 rounded-lg bg-primary-500 text-sm font-medium text-white hover:bg-primary-600 transition-colors cursor-pointer"
                >
                  Create Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
