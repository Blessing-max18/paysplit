'use client';

import { useAuthStore } from '@/stores/auth-store';
import { useCurrentUser } from '@/hooks/use-auth';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import { useState } from 'react';

export default function SettingsPage() {
  const { user } = useAuthStore();
  const [salaryDay, setSalaryDay] = useState(user?.salaryDay?.toString() || '25');

  const handleSalaryDay = async () => {
    try {
      await api.put('/users/me/salary-day', { salaryDay: parseInt(salaryDay) });
      toast.success('Salary day updated');
    } catch {
      toast.error('Failed to update salary day');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-semibold text-gray-850">Settings</h1>

      <Card>
        <h2 className="text-sm font-semibold text-gray-850 mb-4">Profile Information</h2>
        <div className="grid grid-cols-2 gap-4">
          <Input label="First Name" value={user?.firstName || ''} disabled />
          <Input label="Last Name" value={user?.lastName || ''} disabled />
          <Input label="Email" value={user?.email || ''} disabled className="col-span-2" />
          <Input label="Phone" value={user?.phone || ''} disabled />
        </div>
      </Card>

      <Card>
        <h2 className="text-sm font-semibold text-gray-850 mb-4">Salary Day</h2>
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <Input
              label="Day of month (1-31)"
              type="number"
              min={1}
              max={31}
              value={salaryDay}
              onChange={(e) => setSalaryDay(e.target.value)}
            />
          </div>
          <Button onClick={handleSalaryDay}>Save</Button>
        </div>
      </Card>

      <Card>
        <h2 className="text-sm font-semibold text-gray-850 mb-4">Change Password</h2>
        <form className="space-y-4" onSubmit={async (e) => {
          e.preventDefault();
          const form = e.target as HTMLFormElement;
          const data = new FormData(form);
          try {
            await api.post('/auth/change-password', {
              currentPassword: data.get('current'),
              newPassword: data.get('new'),
            });
            toast.success('Password changed');
            form.reset();
          } catch {
            toast.error('Failed to change password');
          }
        }}>
          <Input label="Current Password" type="password" name="current" />
          <Input label="New Password" type="password" name="new" />
          <Button type="submit">Update Password</Button>
        </form>
      </Card>
    </div>
  );
}
