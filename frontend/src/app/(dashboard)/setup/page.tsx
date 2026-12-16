'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/auth-store';
import { useUpdateProfile } from '@/hooks/use-auth';
import { useSalaryAccount, useProvisionAccount } from '@/hooks/use-salary-account';
import { useCreateWallet, useWallets } from '@/hooks/use-wallets';
import {
  useBanks,
  useResolveBankAccount,
  useCreateBeneficiary,
  useBeneficiaries,
} from '@/hooks/use-beneficiaries';
import { useCreateRule } from '@/hooks/use-rules';
import { Input } from '@/components/ui/input';
import { MoneyInput } from '@/components/ui/money-input';
import { AllocationValueInput } from '@/components/rules/allocation-value-input';
import { Select } from '@/components/ui/select';
import { toast } from 'sonner';
import { Briefcase, PiggyBank, Users, RefreshCw, Check, Wallet, Users2, X } from 'lucide-react';

const STEPS = [
  { label: 'Income', sub: 'Salary Info', Icon: Briefcase },
  { label: 'Wallets', sub: 'Savings Pocket', Icon: PiggyBank },
  { label: 'Recipients', sub: 'Beneficiary', Icon: Users },
  { label: 'Rules', sub: 'Split Strategy', Icon: RefreshCw },
];

const WALLET_CATEGORIES = [
  'SAVINGS',
  'EMERGENCY',
  'RENT',
  'BILLS',
  'EDUCATION',
  'TRAVEL',
  'INVESTMENT',
  'OTHER',
] as const;

const BENEFICIARY_CATEGORIES = [
  'FAMILY',
  'PERSONAL',
  'RENT',
  'UTILITIES',
  'EDUCATION',
  'BILLS',
  'OTHER',
] as const;

const COLORS = ['Green', 'Blue', 'Purple', 'Amber', 'Red', 'Teal'];

const toTitle = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
const toKobo = (s: string) => Math.round(Number(s.replace(/[^\d.]/g, '')) * 100);

export default function SetupPage() {
  const router = useRouter();
  const { user } = useAuthStore();

  const updateProfile = useUpdateProfile();
  const { data: salaryAccount } = useSalaryAccount();
  const provisionAccount = useProvisionAccount({ silent: true });
  const createWallet = useCreateWallet();
  const { data: banks } = useBanks();
  const resolve = useResolveBankAccount();
  const createBeneficiary = useCreateBeneficiary();
  const { data: wallets } = useWallets();
  const { data: beneficiaries } = useBeneficiaries();
  const createRule = useCreateRule();

  const [step, setStep] = useState(0);

  // Step 1 — salary
  const [employer, setEmployer] = useState('');
  const [monthlySalary, setMonthlySalary] = useState('');
  const [payday, setPayday] = useState(String(user?.salaryDay || 28));

  // Step 2 — wallet
  const [walletName, setWalletName] = useState('');
  const [walletCategory, setWalletCategory] = useState<(typeof WALLET_CATEGORIES)[number]>('EMERGENCY');
  const [walletTarget, setWalletTarget] = useState('');
  const [walletColor, setWalletColor] = useState('Green');
  const [noTarget, setNoTarget] = useState(false);

  // Step 3 — beneficiary
  const [bankCode, setBankCode] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [benCategory, setBenCategory] = useState<(typeof BENEFICIARY_CATEGORIES)[number]>('FAMILY');
  const [narration, setNarration] = useState('');
  const [resolvedName, setResolvedName] = useState('');

  // Step 4 — rule
  const [ruleName, setRuleName] = useState('');
  const [priority, setPriority] = useState('10');
  const [destinationType, setDestinationType] = useState<'WALLET' | 'BENEFICIARY'>('WALLET');
  const [destinationId, setDestinationId] = useState('');
  const [method, setMethod] = useState<'FIXED' | 'PERCENT'>('FIXED');
  const [allocValue, setAllocValue] = useState('');

  // Must be KYC-approved to configure partitions
  useEffect(() => {
    if (user && user.kycStatus !== 'APPROVED') {
      router.replace('/kyc');
    }
  }, [user, router]);

  // Let people leave the wizard: the overlay covers the navbar, so without
  // these there is no way out once past the first step.
  const exitSetup = () => router.push('/dashboard');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') exitSetup();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-resolve bank account
  useEffect(() => {
    if (bankCode && accountNumber.length === 10) {
      resolve.mutate(
        { bankCode, accountNumber },
        { onSuccess: (data: any) => setResolvedName(data.accountName || '') }
      );
    } else {
      setResolvedName('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bankCode, accountNumber]);

  // ---- Step handlers ----
  const handleSalaryNext = async () => {
    const day = Number(payday);
    if (day) {
      try {
        await updateProfile.mutateAsync({ salaryDay: day });
      } catch {
        /* hook shows toast */
      }
    }
    if (!salaryAccount) {
      try {
        await provisionAccount.mutateAsync();
      } catch {
        // Not fatal to setup: the rest of the wizard does not depend on it, so
        // say what it means rather than failing the step with a red error.
        toast.message('Your salary account is still being set up', {
          description: 'You can finish the rest of setup — it will appear on your dashboard once ready.',
        });
      }
    }
    setStep(1);
  };

  const handleWalletNext = async () => {
    if (!walletName.trim()) {
      toast.error('Enter a wallet name');
      return;
    }
    try {
      await createWallet.mutateAsync({
        name: walletName.trim(),
        category: walletCategory,
        targetKobo: !noTarget && walletTarget ? toKobo(walletTarget) : undefined,
      });
      setStep(2);
    } catch {
      /* hook shows toast */
    }
  };

  const handleBeneficiaryNext = async () => {
    if (!bankCode) {
      toast.error('Select a bank');
      return;
    }
    if (accountNumber.length !== 10) {
      toast.error('Enter a valid 10-digit account number');
      return;
    }
    try {
      await createBeneficiary.mutateAsync({
        name: resolvedName || 'Beneficiary',
        category: benCategory,
        bankCode,
        accountNumber,
        narration: narration || undefined,
      });
      setStep(3);
    } catch {
      /* hook shows toast */
    }
  };

  const handleCreateRule = async () => {
    if (!ruleName.trim()) {
      toast.error('Enter a rule name');
      return;
    }
    if (!destinationId) {
      toast.error(`Select a ${destinationType === 'WALLET' ? 'wallet' : 'beneficiary'}`);
      return;
    }
    if (!allocValue) {
      toast.error('Enter an allocation value');
      return;
    }
    if (method === 'PERCENT' && Number(allocValue.replace(/[^\d.]/g, '')) > 100) {
      toast.error('A percentage cannot be more than 100');
      return;
    }
    try {
      await createRule.mutateAsync({
        name: ruleName.trim(),
        destinationType,
        destinationId,
        method,
        priority: Number(priority),
        ...(method === 'FIXED'
          ? { amountKobo: toKobo(allocValue) }
          : { percentage: Number(allocValue.replace(/[^\d.]/g, '')) }),
      });
      toast.success('Setup complete! Your partitions are live.');
      router.push('/dashboard');
    } catch {
      /* hook shows toast */
    }
  };

  const busy =
    updateProfile.isPending ||
    provisionAccount.isPending ||
    createWallet.isPending ||
    createBeneficiary.isPending ||
    createRule.isPending;

  const destinationOptions =
    destinationType === 'WALLET'
      ? (wallets || []).map((w) => ({
          value: w.id,
          label: `${w.name} (current bal: ₦${(Number(w.balanceKobo) / 100).toLocaleString()})`,
        }))
      : (beneficiaries || []).map((b) => ({
          value: b.id,
          label: `${b.name} — ${b.bankName}`,
        }));

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-start sm:items-center justify-center px-4 py-8 overflow-y-auto">
      <div className="w-full max-w-[640px] bg-white rounded-2xl shadow-xl my-auto">
        {/* Header */}
        <div className="relative px-6 sm:px-10 pt-8 pb-5 text-center rounded-t-2xl bg-gradient-to-b from-primary-50/60 to-white">
          <button
            onClick={exitSetup}
            aria-label="Close setup"
            title="Close (Esc)"
            className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <h1 className="text-xl font-semibold text-gray-850">Configure your Salary Partitions</h1>
          <p className="text-sm text-gray-500 mt-1">
            Complete 5 steps to activate automated payroll distribution.
          </p>

          {/* Stepper */}
          <div className="flex items-start justify-center gap-0 mt-6">
            {STEPS.map((s, i) => {
              const done = i < step;
              const active = i === step;
              return (
                <div key={s.label} className="flex items-start">
                  <div className="flex flex-col items-center w-[84px]">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
                        done || active ? 'bg-primary-100 text-primary-600' : 'bg-gray-100 text-gray-400'
                      }`}
                    >
                      {done ? <Check className="w-5 h-5" strokeWidth={3} /> : <s.Icon className="w-5 h-5" />}
                    </div>
                    <span
                      className={`mt-2 text-xs font-medium ${
                        done || active ? 'text-gray-850' : 'text-gray-400'
                      }`}
                    >
                      {s.label}
                    </span>
                    <span className="text-[10px] text-gray-400">{s.sub}</span>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div
                      className={`mt-5 h-0.5 w-6 sm:w-8 rounded-full ${
                        i < step ? 'bg-primary-500' : 'bg-gray-200'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="px-6 sm:px-10 py-6">
          {/* STEP 1 — Salary */}
          {step === 0 && (
            <div>
              <h2 className="text-base font-semibold text-gray-850 mb-5">Salary Income Source</h2>

              <div className="space-y-5">
                <Input
                  label="Employer"
                  placeholder="Talent Nation"
                  value={employer}
                  onChange={(e) => setEmployer(e.target.value)}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <MoneyInput
                    label="Monthly Salary Amount"
                    placeholder="850,000"
                    value={monthlySalary}
                    onValueChange={setMonthlySalary}
                  />
                  <Select
                    label="Expected Payday Day of Month"
                    value={payday}
                    onChange={(e) => setPayday(e.target.value)}
                    options={Array.from({ length: 31 }, (_, i) => {
                      const d = i + 1;
                      const suffix =
                        d % 10 === 1 && d !== 11
                          ? 'st'
                          : d % 10 === 2 && d !== 12
                          ? 'nd'
                          : d % 10 === 3 && d !== 13
                          ? 'rd'
                          : 'th';
                      return { value: String(d), label: `${d}${suffix}` };
                    })}
                  />
                </div>
              </div>

              <div className="flex gap-4 mt-8">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 h-12 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  Skip
                </button>
                <button
                  onClick={handleSalaryNext}
                  disabled={busy}
                  className="flex-1 h-12 rounded-xl bg-primary-500 text-white text-sm font-medium hover:bg-primary-600 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'Saving…' : 'Next'}
                </button>
              </div>
            </div>
          )}

          {/* STEP 2 — Wallet */}
          {step === 1 && (
            <div>
              <h2 className="text-base font-semibold text-gray-850 mb-5">Create First Wallet</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Wallet Name *"
                  placeholder="e.g Children school fees"
                  value={walletName}
                  onChange={(e) => setWalletName(e.target.value)}
                />
                <Select
                  label="Select Category"
                  value={walletCategory}
                  onChange={(e) => setWalletCategory(e.target.value as any)}
                  options={WALLET_CATEGORIES.map((c) => ({ value: c, label: toTitle(c) }))}
                />
                <div>
                  <Input
                    label="Budget Target Amount (₦)"
                    placeholder="e.g ₦1,500,000"
                    value={walletTarget}
                    onChange={(e) => setWalletTarget(e.target.value)}
                    disabled={noTarget}
                  />
                  <label className="flex items-center gap-2 mt-2.5 text-xs text-gray-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={noTarget}
                      onChange={(e) => setNoTarget(e.target.checked)}
                      className="w-4 h-4 rounded border-gray-300 text-primary-500"
                    />
                    No Targeted Amount
                  </label>
                </div>
                <Select
                  label="Accent Color"
                  value={walletColor}
                  onChange={(e) => setWalletColor(e.target.value)}
                  options={COLORS.map((c) => ({ value: c, label: c }))}
                />
              </div>

              <div className="flex gap-4 mt-8">
                <button
                  onClick={() => setStep(0)}
                  className="flex-1 h-12 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  Go Back
                </button>
                <button
                  onClick={handleWalletNext}
                  disabled={busy}
                  className="flex-1 h-12 rounded-xl bg-primary-500 text-white text-sm font-medium hover:bg-primary-600 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'Creating…' : 'Next'}
                </button>
              </div>
            </div>
          )}

          {/* STEP 3 — Beneficiary */}
          {step === 2 && (
            <div>
              <h2 className="text-base font-semibold text-gray-850 mb-5">
                Create First Recipient/Beneficiary
              </h2>

              <div className="space-y-4">
                <Select
                  label="Bank Name *"
                  placeholder="e.g Access bank"
                  value={bankCode}
                  onChange={(e) => setBankCode(e.target.value)}
                  options={(banks || []).map((b) => ({ value: b.code, label: b.name }))}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Input
                      label="Account Number (10 Digits)"
                      placeholder="e.g 1234567898"
                      value={accountNumber}
                      onChange={(e) =>
                        setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 10))
                      }
                      maxLength={10}
                    />
                    {resolve.isPending && (
                      <p className="text-xs text-gray-400 mt-1.5">Resolving…</p>
                    )}
                    {resolvedName && (
                      <p className="flex items-center gap-1.5 text-xs text-green-600 font-medium mt-1.5">
                        {resolvedName}
                        <Check className="w-3.5 h-3.5" strokeWidth={3} />
                      </p>
                    )}
                  </div>
                  <Select
                    label="Select Category"
                    value={benCategory}
                    onChange={(e) => setBenCategory(e.target.value as any)}
                    options={BENEFICIARY_CATEGORIES.map((c) => ({ value: c, label: toTitle(c) }))}
                  />
                </div>

                <Input
                  label="Payment Narration / Reference Note (optional)"
                  placeholder="e.g., payment for rent"
                  value={narration}
                  onChange={(e) => setNarration(e.target.value)}
                />
              </div>

              <div className="flex gap-4 mt-8">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 h-12 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  Go Back
                </button>
                <button
                  onClick={handleBeneficiaryNext}
                  disabled={busy}
                  className="flex-1 h-12 rounded-xl bg-primary-500 text-white text-sm font-medium hover:bg-primary-600 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {busy ? 'Saving…' : 'Create Split Rule'}
                </button>
              </div>
            </div>
          )}

          {/* STEP 4 — Rule */}
          {step === 3 && (
            <div>
              <h2 className="text-base font-semibold text-gray-850 mb-5">Create First Split Rule</h2>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Rule Name *"
                    placeholder="e.g Payment for gbese"
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                  />
                  <Select
                    label="Priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    options={Array.from({ length: 10 }, (_, i) => ({
                      value: String(i + 1),
                      label: String(i + 1),
                    }))}
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-medium text-gray-700 mb-2">
                    Destination Type <span className="text-danger">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {([
                      { key: 'WALLET', title: 'Move to Wallet', sub: 'Internal budget, savings acc…', Icon: Wallet },
                      { key: 'BENEFICIARY', title: 'Send to Beneficiary', sub: 'External bank payout', Icon: Users2 },
                    ] as const).map((opt) => (
                      <button
                        key={opt.key}
                        onClick={() => {
                          setDestinationType(opt.key);
                          setDestinationId('');
                        }}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                          destinationType === opt.key
                            ? 'border-primary-500 ring-1 ring-primary-500/20'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500">
                            <opt.Icon className="w-4 h-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-medium text-gray-850 truncate">{opt.title}</span>
                            <span className="block text-xs text-gray-400 truncate">{opt.sub}</span>
                          </span>
                        </span>
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            destinationType === opt.key ? 'border-primary-500' : 'border-gray-300'
                          }`}
                        >
                          {destinationType === opt.key && (
                            <span className="h-2 w-2 rounded-full bg-primary-500" />
                          )}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <Select
                  label={destinationType === 'WALLET' ? 'Select Wallet *' : 'Select Beneficiary *'}
                  placeholder={
                    destinationType === 'WALLET' ? 'Choose a wallet' : 'Choose a beneficiary'
                  }
                  value={destinationId}
                  onChange={(e) => setDestinationId(e.target.value)}
                  options={destinationOptions}
                />

                <div>
                  <label className="block text-[13px] font-medium text-gray-700 mb-2">
                    Allocation Method &amp; Value <span className="text-danger">*</span>
                  </label>
                  <div className="inline-flex rounded-lg bg-gray-100 p-1 mb-3">
                    {([
                      { key: 'FIXED', label: 'Fix Amount (₦)' },
                      { key: 'PERCENT', label: 'Percentage (%)' },
                    ] as const).map((m) => (
                      <button
                        key={m.key}
                        onClick={() => { setMethod(m.key); setAllocValue(''); }}
                        className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                          method === m.key ? 'bg-white text-gray-850 shadow-sm' : 'text-gray-500'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                  <AllocationValueInput
                    method={method}
                    value={allocValue}
                    onValueChange={setAllocValue}
                  />
                </div>
              </div>

              <button
                onClick={handleCreateRule}
                disabled={busy}
                className="mt-8 w-full h-12 rounded-xl bg-primary-500 text-white text-sm font-medium hover:bg-primary-600 transition-colors cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Finishing…' : 'Complete Setup & Launch Dashboard'}
              </button>
            </div>
          )}

          {/* Always-available way out of the wizard */}
          <div className="mt-5 text-center">
            <button
              onClick={exitSetup}
              className="text-sm text-gray-500 hover:text-gray-700 cursor-pointer"
            >
              I&apos;ll do this later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
