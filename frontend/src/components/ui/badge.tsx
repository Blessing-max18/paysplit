const statusStyles = {
  success: 'bg-success-light text-green-700 border-green-200',
  pending: 'bg-warning-light text-amber-700 border-amber-200',
  failed: 'bg-danger-light text-red-700 border-red-200',
  active: 'bg-success-light text-green-700 border-green-200',
  paused: 'bg-gray-50 text-gray-600 border-gray-200',
  draft: 'bg-primary-50 text-primary-700 border-primary-200',
  default: 'bg-gray-50 text-gray-600 border-gray-200',
};

interface BadgeProps {
  status: keyof typeof statusStyles | string;
  children: React.ReactNode;
  className?: string;
}

export function Badge({ status, children, className = '' }: BadgeProps) {
  const style = statusStyles[status as keyof typeof statusStyles] || statusStyles.default;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${style} ${className}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          status === 'success' || status === 'active' ? 'bg-success' :
          status === 'pending' ? 'bg-warning' :
          status === 'failed' ? 'bg-danger' :
          'bg-gray-400'
        }`}
      />
      {children}
    </span>
  );
}
