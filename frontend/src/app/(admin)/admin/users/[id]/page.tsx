'use client';

import { AdminLayout } from '@/components/admin/admin-layout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ChevronRight, ChevronLeft, Search, Eye, Trash2, ArrowUpRight, ArrowDownLeft, Copy } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

type Tab = 'transactions' | 'split' | 'wallets' | 'beneficiary' | 'profile';

const stats = [
  { label: 'Active Wallet', value: '3', sub: 'Cumulative balance: NGN 2,780,000.00' },
  { label: 'Saved Beneficiaries', value: '4', sub: 'Across 3 categories' },
  { label: 'Active Split Rule', value: '3', sub: '' },
  { label: 'Expected Salary Date', value: '25th of month', sub: '', isText: true },
];

const transactions = [
  { ref: 'PAY-20261025-9901', dest: 'Dec Trip Fund Wallet', category: 'Savings', date: 'Nov 21, 2025 | 12:00PM', status: 'Success', amount: '-₦850,000', isCredit: false },
  { ref: 'PAY-20261025-9901', dest: 'Transfer to Funke Adebayo', category: 'Food & Drinks', date: 'Nov 21, 2025 | 12:00PM', status: 'Success', amount: '-₦850,000', isCredit: false },
  { ref: 'PAY-20261025-9901', dest: 'Transfer to Glory Adebayo', category: 'Family Support', date: 'Nov 21, 2025 | 12:00PM', status: 'Success', amount: '-₦850,000', isCredit: false },
  { ref: 'PAY-20261025-9901', dest: 'Emergency Buffer Wallet', category: 'Emergency', date: 'Nov 21, 2025 | 12:00PM', status: 'Success', amount: '-₦850,000', isCredit: false },
  { ref: 'PAY-20261025-9901', dest: 'Transfer from Talent Nation', category: 'Salary', date: 'Nov 21, 2025 | 12:00PM', status: 'Success', amount: '₦850,000', isCredit: true },
  { ref: 'PAY-20261025-9901', dest: 'Dec Trip Fund Wallet', category: 'Savings', date: 'Nov 21, 2025 | 12:00PM', status: 'Success', amount: '-₦850,000', isCredit: false },
  { ref: 'PAY-20261025-9901', dest: 'Transfer to Funke Adebayo', category: 'Food & Drinks', date: 'Nov 21, 2025 | 12:00PM', status: 'Success', amount: '-₦850,000', isCredit: false },
  { ref: 'PAY-20261025-9901', dest: 'Transfer to Glory Adebayo', category: 'Family Support', date: 'Nov 21, 2025 | 12:00PM', status: 'Success', amount: '-₦850,000', isCredit: false },
  { ref: 'PAY-20261025-9901', dest: 'Emergency Buffer Wallet', category: 'Emergency', date: 'Nov 21, 2025 | 12:00PM', status: 'Success', amount: '-₦850,000', isCredit: false },
  { ref: 'PAY-20261025-9901', dest: 'Transfer from Talent Nation', category: 'Salary', date: 'Nov 21, 2025 | 12:00PM', status: 'Success', amount: '₦850,000', isCredit: true },
];

const splitRules = [
  { name: "Mother's Monthly Allowance", dest: 'Mrs. Funke Adebayo (GTBank)', method: '₦50,000', date: 'Nov 21, 2025 | 12:00PM', allocated: '₦50,000' },
  { name: 'Freelance Tax Allocation', dest: 'Tax & Compliance Reserve (wallet)', method: '15%', date: 'Nov 21, 2025 | 12:00PM', allocated: '₦37,500' },
  { name: 'Emergency Fund', dest: 'Emergency Fund (wallet)', method: '10%', date: 'Nov 21, 2025 | 12:00PM', allocated: '₦45,000' },
];

const wallets = [
  { name: 'Dec Trip Fund', category: 'Vacation', balance: '₦220,000', target: '₦1,500,000', percent: 30, color: 'from-blue-50 to-blue-100/50', iconBg: 'bg-blue-500' },
  { name: 'Emergency Buffer', category: 'Emergency', balance: '₦220,000', target: '₦1,500,000', percent: 75, color: 'from-green-50 to-emerald-100/50', iconBg: 'bg-orange-500' },
  { name: 'Wealth Pocket', category: 'Investment', balance: '₦220,000', target: '₦1,500,000', percent: 90, color: 'from-purple-50 to-violet-100/50', iconBg: 'bg-purple-500' },
];

const beneficiaries = [
  { name: 'Funke Adebayo', bank: 'Zenith Bank PLC', account: '*****4857', category: 'Food & Drinks', nextSplit: 'Nov 25th' },
  { name: 'Funke Adebayo', bank: 'Zenith Bank PLC', account: '*****4857', category: 'Food & Drinks', nextSplit: 'Nov 25th' },
  { name: 'Funke Adebayo', bank: 'Zenith Bank PLC', account: '*****4857', category: 'Food & Drinks', nextSplit: 'Nov 25th' },
  { name: 'Funke Adebayo', bank: 'Zenith Bank PLC', account: '*****4857', category: 'Food & Drinks', nextSplit: 'Nov 25th' },
];

export default function AdminUserDetailPage() {
  const [activeTab, setActiveTab] = useState<Tab>('transactions');
  const [page, setPage] = useState(1);
  const [txFilter, setTxFilter] = useState<'all' | 'wallet' | 'beneficiary'>('all');

  const tabs: { key: Tab; label: string }[] = [
    { key: 'transactions', label: 'Transactions' },
    { key: 'split', label: 'Split' },
    { key: 'wallets', label: 'Wallets' },
    { key: 'beneficiary', label: 'Beneficiary' },
    { key: 'profile', label: 'Profile & Verification' },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold text-gray-850">Users</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            <Link href="/admin/overview" className="text-primary-500 hover:text-primary-600">Dashboard</Link>
            {' / '}
            <Link href="/admin/users" className="text-primary-500 hover:text-primary-600">Manage Users</Link>
            {' / '}
            <span className="text-gray-500">Samuel Osie</span>
          </p>
        </div>

        {/* Profile header */}
        <Card>
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-200 to-orange-300 flex items-center justify-center text-xl font-bold text-white shrink-0">
              SO
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-2xl font-bold text-gray-850">Samuel Osie</h2>
                <span className="inline-flex px-2 py-0.5 rounded text-[11px] font-medium text-green-600 bg-green-50 border border-green-200">Verified</span>
              </div>
              <div className="flex items-center gap-4 mt-1">
                <span className="text-sm text-gray-500">samuelosie@creativelabs.io</span>
                <span className="text-sm text-gray-400">Country: Nigeria</span>
                <span className="text-sm text-gray-400">Joined: 2026-02-14</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Stat cards */}
        <div className="grid grid-cols-4 gap-4">
          {stats.map((stat, i) => (
            <div key={i} className="border border-gray-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-gray-500">{stat.label}</span>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </div>
              <p className={`${stat.isText ? 'text-2xl' : 'text-3xl'} font-bold text-gray-850 ${stat.isText ? '' : 'font-mono'}`}>
                {stat.value}
              </p>
              {stat.sub && <span className="text-xs text-gray-400 mt-1">{stat.sub}</span>}
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 text-sm font-medium rounded-lg cursor-pointer transition-colors ${
                activeTab === tab.key
                  ? 'bg-gray-850 text-white'
                  : 'text-gray-500 hover:bg-gray-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'transactions' && (
          <Card padding={false}>
            <div className="p-6 pb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold text-gray-850">Financial Activity</h3>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200">
                  <Search className="w-4 h-4 text-gray-400" />
                  <input type="text" placeholder="Search" className="text-sm outline-none w-28 bg-transparent" />
                </div>
                <div className="flex items-center rounded-lg border border-gray-200 overflow-hidden text-sm">
                  {(['all', 'wallet', 'beneficiary'] as const).map((f) => (
                    <button key={f} onClick={() => setTxFilter(f)}
                      className={`px-4 py-2 font-medium cursor-pointer capitalize ${txFilter === f ? 'bg-gray-100 text-gray-850' : 'text-gray-500'}`}>
                      {f === 'all' ? 'All' : f === 'wallet' ? 'Wallet' : 'Beneficiary'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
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
                  <th className="px-3 py-3 w-8" />
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx, i) => (
                  <tr key={i} className="border-t border-gray-50 hover:bg-gray-50/50">
                    <td className="px-6 py-3"><input type="checkbox" className="w-4 h-4 rounded border-gray-300" /></td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-600">{tx.ref}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center ${tx.isCredit ? 'bg-green-50' : 'bg-blue-50'}`}>
                          {tx.isCredit ? <ArrowDownLeft className="w-3 h-3 text-green-500" /> : <ArrowUpRight className="w-3 h-3 text-primary-500" />}
                        </div>
                        <span className="text-sm text-gray-850">{tx.dest}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3"><span className="inline-flex px-2 py-0.5 rounded border border-gray-200 text-xs text-gray-600">{tx.category}</span></td>
                    <td className="px-4 py-3 text-xs text-gray-500">{tx.date}</td>
                    <td className="px-4 py-3"><Badge status="success">{tx.status}</Badge></td>
                    <td className={`px-4 py-3 text-right font-medium font-mono text-xs ${tx.isCredit ? 'text-green-500' : 'text-red-500'}`}>{tx.amount}</td>
                    <td className="px-3 py-3"><ChevronRight className="w-4 h-4 text-gray-300" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
              <span className="text-xs text-gray-400">Showing 10 of 2,045 activity entries</span>
              <div className="flex items-center gap-1">
                <button className="w-8 h-8 rounded-full border border-gray-200 text-gray-400 hover:bg-gray-50 cursor-pointer flex items-center justify-center"><ChevronLeft className="w-4 h-4" /></button>
                {[1, 2, 3, 4, 5].map((p) => (
                  <button key={p} onClick={() => setPage(p)} className={`w-8 h-8 rounded-full text-sm font-medium cursor-pointer flex items-center justify-center ${page === p ? 'bg-gray-850 text-white' : 'text-gray-600 hover:bg-gray-50'}`}>{p}</button>
                ))}
                <span className="text-gray-400 px-1">...</span>
                <button className="w-8 h-8 rounded-full text-sm font-medium text-gray-600 hover:bg-gray-50 cursor-pointer flex items-center justify-center">10</button>
                <button className="w-8 h-8 rounded-full border border-gray-200 text-gray-400 hover:bg-gray-50 cursor-pointer flex items-center justify-center"><ChevronRight className="w-4 h-4" /></button>
              </div>
            </div>
          </Card>
        )}

        {activeTab === 'split' && (
          <Card padding={false}>
            <div className="p-6 pb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold text-gray-850">All Split Rules</h3>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200">
                  <Search className="w-4 h-4 text-gray-400" />
                  <input type="text" placeholder="Search" className="text-sm outline-none w-28 bg-transparent" />
                </div>
                <div className="flex items-center rounded-lg border border-gray-200 overflow-hidden text-sm">
                  {['All', 'Active', 'Paused'].map((f) => (
                    <button key={f} className="px-4 py-2 font-medium cursor-pointer text-gray-500 hover:bg-gray-50 first:bg-gray-100 first:text-gray-850">{f}</button>
                  ))}
                </div>
              </div>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-t border-gray-100">
                  <th className="text-left text-xs font-medium text-gray-500 px-6 py-3 w-8"><input type="checkbox" className="w-4 h-4 rounded border-gray-300" /></th>
                  <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Rule Name</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Destination</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Method</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Date Created</th>
                  <th className="text-right text-xs font-medium text-gray-500 px-4 py-3">Allocated This Month</th>
                </tr>
              </thead>
              <tbody>
                {splitRules.map((rule, i) => (
                  <tr key={i} className="border-t border-gray-50 hover:bg-gray-50/50">
                    <td className="px-6 py-3.5"><input type="checkbox" className="w-4 h-4 rounded border-gray-300" /></td>
                    <td className="px-4 py-3.5 font-medium text-gray-850">{rule.name}</td>
                    <td className="px-4 py-3.5 text-gray-600">{rule.dest}</td>
                    <td className="px-4 py-3.5 font-medium text-gray-850 font-mono">{rule.method}</td>
                    <td className="px-4 py-3.5 text-xs text-gray-500">{rule.date}</td>
                    <td className="px-4 py-3.5 text-right font-bold text-gray-850 font-mono">{rule.allocated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-6 py-3 border-t border-gray-100">
              <span className="text-xs text-gray-400">Showing 5 of 7 activity entries</span>
            </div>
          </Card>
        )}

        {activeTab === 'wallets' && (
          <>
            <div className="grid grid-cols-3 gap-5">
              {wallets.map((w, i) => (
                <div key={i} className={`bg-gradient-to-br ${w.color} rounded-2xl p-5 border border-gray-100`}>
                  <div className="flex items-start justify-between mb-5">
                    <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 ${w.iconBg} rounded-xl flex items-center justify-center`}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" /><path d="M3 5v14a2 2 0 0 0 2 2h16v-5" /><path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-850">{w.name}</p>
                        <p className="text-xs text-gray-500">{w.category}</p>
                      </div>
                    </div>
                    <p className="text-xl font-bold text-gray-850 font-mono">{w.balance}</p>
                  </div>
                  <div className="mb-3">
                    <div className="flex justify-between text-xs text-gray-500 mb-2">
                      <span>Target: {w.target}</span>
                      <span className="font-semibold text-gray-700">{w.percent}%</span>
                    </div>
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden relative">
                      <div className="h-full bg-gray-850 rounded-full relative" style={{ width: `${w.percent}%` }}>
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-4 h-4 bg-gray-400 rounded-full border-2 border-white shadow" />
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-gray-500">Created: Dec 23 2026</span>
                </div>
              ))}
            </div>

            <Card padding={false}>
              <div className="p-6 pb-4 flex items-center justify-between">
                <h3 className="text-base font-semibold text-gray-850">All Wallet Activity</h3>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200">
                    <Search className="w-4 h-4 text-gray-400" />
                    <input type="text" placeholder="Search" className="text-sm outline-none w-28 bg-transparent" />
                  </div>
                  <div className="flex items-center rounded-lg border border-gray-200 overflow-hidden text-sm">
                    {['All', 'Money in', 'Money out'].map((f) => (
                      <button key={f} className="px-4 py-2 font-medium cursor-pointer text-gray-500 hover:bg-gray-50 first:bg-gray-100 first:text-gray-850">{f}</button>
                    ))}
                  </div>
                </div>
              </div>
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
                    <th className="px-3 py-3 w-8" />
                  </tr>
                </thead>
                <tbody>
                  {transactions.slice(0, 5).map((tx, i) => (
                    <tr key={i} className="border-t border-gray-50 hover:bg-gray-50/50">
                      <td className="px-6 py-3"><input type="checkbox" className="w-4 h-4 rounded border-gray-300" /></td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-600">{tx.ref}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center ${tx.isCredit ? 'bg-green-50' : 'bg-blue-50'}`}>
                            {tx.isCredit ? <ArrowDownLeft className="w-3 h-3 text-green-500" /> : <ArrowUpRight className="w-3 h-3 text-primary-500" />}
                          </div>
                          <span className="text-sm text-gray-850">{tx.dest}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3"><span className="inline-flex px-2 py-0.5 rounded border border-gray-200 text-xs text-gray-600">{tx.category}</span></td>
                      <td className="px-4 py-3 text-xs text-gray-500">{tx.date}</td>
                      <td className="px-4 py-3"><Badge status="success">{tx.status}</Badge></td>
                      <td className={`px-4 py-3 text-right font-medium font-mono text-xs ${tx.isCredit ? 'text-green-500' : 'text-red-500'}`}>{tx.amount}</td>
                      <td className="px-3 py-3"><ChevronRight className="w-4 h-4 text-gray-300" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
                <span className="text-xs text-gray-400">Showing 10 of 2,045 activity entries</span>
                <div className="flex items-center gap-1">
                  <button className="w-8 h-8 rounded-full border border-gray-200 text-gray-400 hover:bg-gray-50 cursor-pointer flex items-center justify-center"><ChevronLeft className="w-4 h-4" /></button>
                  {[1, 2, 3, 4, 5].map((p) => (
                    <button key={p} onClick={() => setPage(p)} className={`w-8 h-8 rounded-full text-sm font-medium cursor-pointer flex items-center justify-center ${page === p ? 'bg-primary-500 text-white' : 'text-gray-600 hover:bg-gray-50'}`}>{p}</button>
                  ))}
                  <span className="text-gray-400 px-1">...</span>
                  <button className="w-8 h-8 rounded-full text-sm font-medium text-gray-600 hover:bg-gray-50 cursor-pointer flex items-center justify-center">10</button>
                  <button className="w-8 h-8 rounded-full border border-gray-200 text-gray-400 hover:bg-gray-50 cursor-pointer flex items-center justify-center"><ChevronRight className="w-4 h-4" /></button>
                </div>
              </div>
            </Card>
          </>
        )}

        {activeTab === 'beneficiary' && (
          <Card padding={false}>
            <div className="p-6 pb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold text-gray-850">All Beneficiary</h3>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200">
                  <Search className="w-4 h-4 text-gray-400" />
                  <input type="text" placeholder="Search" className="text-sm outline-none w-28 bg-transparent" />
                </div>
                <div className="flex items-center rounded-lg border border-gray-200 overflow-hidden text-sm">
                  {['All', 'Active', 'Paused'].map((f) => (
                    <button key={f} className="px-4 py-2 font-medium cursor-pointer text-gray-500 hover:bg-gray-50 first:bg-gray-100 first:text-gray-850">{f}</button>
                  ))}
                </div>
              </div>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-t border-gray-100">
                  <th className="text-left text-xs font-medium text-gray-500 px-6 py-3 w-8"><input type="checkbox" className="w-4 h-4 rounded border-gray-300" /></th>
                  <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Recipient / Entity</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Bank Name</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Account Number</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Category</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Next split</th>
                  <th className="text-center text-xs font-medium text-gray-500 px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {beneficiaries.map((b, i) => (
                  <tr key={i} className="border-t border-gray-50 hover:bg-gray-50/50">
                    <td className="px-6 py-3.5"><input type="checkbox" className="w-4 h-4 rounded border-gray-300" /></td>
                    <td className="px-4 py-3.5 font-medium text-gray-850">{b.name}</td>
                    <td className="px-4 py-3.5 text-gray-600">{b.bank}</td>
                    <td className="px-4 py-3.5 text-gray-600 font-mono">{b.account}</td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex px-2.5 py-0.5 rounded border border-gray-200 text-xs text-gray-600">{b.category}</span>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-gray-600">{b.nextSplit}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-center gap-2">
                        <Eye className="w-4 h-4 text-gray-400 cursor-pointer" />
                        <Trash2 className="w-4 h-4 text-red-400 cursor-pointer" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-6 py-3 border-t border-gray-100">
              <span className="text-xs text-gray-400">Showing 5 of 7 activity entries</span>
            </div>
          </Card>
        )}

        {activeTab === 'profile' && (
          <div className="grid grid-cols-3 gap-5">
            {/* Left column */}
            <div className="space-y-5">
              <Card>
                <h3 className="text-base font-semibold text-gray-850 mb-4">Account Details</h3>
                <div className="border border-gray-200 rounded-xl p-4 space-y-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-gray-400">Account Number:</p>
                      <Copy className="w-3.5 h-3.5 text-gray-400 cursor-pointer" />
                    </div>
                    <p className="text-2xl font-bold text-gray-850 font-mono mt-1">1029384756</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Account Name:</p>
                    <p className="text-sm font-semibold text-gray-850">Paul Clarke</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Bank Name:</p>
                    <p className="text-sm font-semibold text-gray-850">Providus Bank / PaySplit</p>
                  </div>
                </div>
              </Card>

              <Card>
                <h3 className="text-base font-semibold text-gray-850 mb-4">Other Details</h3>
                <div className="border border-gray-200 rounded-xl p-4 space-y-3">
                  <div>
                    <p className="text-xs text-gray-400">Salary Amount:</p>
                    <p className="text-sm font-semibold text-gray-850">+234 803 ••• 1928</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Phone Number:</p>
                    <p className="text-sm font-semibold text-gray-850">+234 803 ••• 1928</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Government ID / BVN / NIN:</p>
                    <p className="text-sm font-semibold text-gray-850">******4821</p>
                  </div>
                </div>
              </Card>
            </div>

            {/* Right column */}
            <div className="col-span-2">
              <Card>
                <h3 className="text-base font-semibold text-gray-850 mb-4">KYC Verification Checklist:</h3>
                <div className="border border-gray-200 rounded-xl divide-y divide-gray-100">
                  <div className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-850">Biometric Selfie</p>
                      <p className="text-xs text-gray-400">Submitted: 2026-02-14</p>
                    </div>
                    <div className="text-right">
                      <span className="inline-flex px-2 py-0.5 rounded text-[11px] font-medium text-green-600 bg-green-50">Approved</span>
                      <p className="text-[11px] text-gray-400 mt-0.5">by: Automated Liveness AI</p>
                    </div>
                  </div>
                  <div className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-850">BVN</p>
                      <p className="text-xs text-gray-400">Submitted: 2026-02-14</p>
                    </div>
                    <span className="inline-flex px-2 py-0.5 rounded text-[11px] font-medium text-green-600 bg-green-50">Approved</span>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
