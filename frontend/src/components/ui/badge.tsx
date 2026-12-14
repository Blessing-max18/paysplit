const statusStyles = {
  success: 'bg-green-50 text-success border-green-200',
  pending: 'bg-yellow-50 text-warning border-yellow-200',
  failed: 'bg-red-50 text-danger border-red-200',
  active: 'bg-green-50 text-success border-green-200',
  paused: 'bg-gray-50 text-gray-600 border-gray-200',
  draft: 'bg-blue-50 text-primary-600 border-blue-200',
  default: 'bg-gray-50 text-gray-700 border-gray-200',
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
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style} ${className}`}
    >
      {children}
    </span>
  );
}
