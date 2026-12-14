'use client';

import { useWallets } from '@/hooks/use-wallets';
import { useBeneficiaries } from '@/hooks/use-beneficiaries';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatNaira, formatDateShort } from '@/lib/format';
import { Plus, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export default function WalletsPage() {
  const [tab, setTab] = useState<'wallets' | 'beneficiary'>('wallets');
  const { data: wallets, isLoading: walletsLoading } = useWallets();
  const { data: beneficiaries, isLoading: beneficiariesLoading } = useBeneficiaries();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-850">Destinations</h1>
          <p className="text-sm text-gray-500">Dashboard &gt; Destinations</p>
        </div>
        <Link href={tab === 'wallets' ? '/wallets/new' : '/beneficiaries/new'}>
          <Button size="sm">
            <Plus className="w-4 h-4 mr-1" />
            {tab === 'wallets' ? 'Create Wallet' : 'Add Beneficiary'}
          </Button>
        </Link>
      </div>

      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        <button
          onClick={() => setTab('wallets')}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
            tab === 'wallets' ? 'bg-white text-gray-850 shadow-sm' : 'text-gray-500'
          }`}
        >
          Wallets
        </button>
        <button
          onClick={() => setTab('beneficiary')}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
            tab === 'beneficiary' ? 'bg-white text-gray-850 shadow-sm' : 'text-gray-500'
          }`}
        >
          Beneficiary
        </button>
      </div>

      {tab === 'wallets' && (
        <>
          {walletsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-40 bg-gray-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : wallets?.length ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {wallets.map((wallet) => (
                  <Link key={wallet.id} href={`/wallets/${wallet.id}`}>
                    <Card className="hover:shadow-md transition-shadow cursor-pointer">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                          <span className="text-sm font-semibold text-primary-700">{wallet.name[0]}</span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-850">{wallet.name}</p>
                          <p className="text-xs text-gray-500">{wallet.category}</p>
                        </div>
                      </div>
                      <p className="text-xl font-bold text-gray-850">{formatNaira(wallet.balanceKobo)}</p>
                      {wallet.targetKobo && (
                        <div className="mt-3">
                          <div className="flex justify-between text-xs text-gray-500 mb-1">
                            <span>Target: {formatNaira(wallet.targetKobo)}</span>
                            <span>{Math.min(100, Math.round((wallet.balanceKobo / wallet.targetKobo) * 100))}%</span>
                          </div>
                          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary-500 rounded-full"
                              style={{ width: `${Math.min(100, (wallet.balanceKobo / wallet.targetKobo) * 100)}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </Card>
                  </Link>
                ))}
              </div>
            </>
          ) : (
            <Card className="text-center py-12">
              <p className="text-gray-500 mb-2">No wallets yet</p>
              <Link href="/wallets/new">
                <Button size="sm">Create your first wallet</Button>
              </Link>
            </Card>
          )}
        </>
      )}

      {tab === 'beneficiary' && (
        <Card padding={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Beneficiary Name</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Bank Name</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Account Number</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Category</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Date</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {beneficiariesLoading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center">
                      <div className="animate-spin w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full mx-auto" />
                    </td>
                  </tr>
                ) : beneficiaries?.length ? (
                  beneficiaries.map((b) => (
                    <tr key={b.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                      <td className="px-6 py-3 font-medium text-gray-850">{b.name}</td>
                      <td className="px-6 py-3 text-gray-600">{b.bankName}</td>
                      <td className="px-6 py-3 text-gray-600">****{b.accountNumber.slice(-4)}</td>
                      <td className="px-6 py-3"><Badge status="default">{b.category}</Badge></td>
                      <td className="px-6 py-3 text-gray-500 text-xs">{formatDateShort(b.createdAt)}</td>
                      <td className="px-6 py-3">
                        <Link href={`/beneficiaries/${b.id}`}>
                          <ChevronRight className="w-4 h-4 text-gray-400" />
                        </Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                      No beneficiaries yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
