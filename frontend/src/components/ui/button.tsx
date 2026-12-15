import { ButtonHTMLAttributes, forwardRef } from 'react';

const variants = {
  primary:
    'bg-primary-500 text-white shadow-sm shadow-primary-500/20 hover:bg-primary-600 active:bg-primary-700 disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none',
  outline:
    'border border-gray-200 text-gray-800 hover:bg-gray-50 hover:border-gray-300 active:bg-gray-100 disabled:text-gray-400 disabled:bg-gray-50',
  danger:
    'bg-danger text-white shadow-sm shadow-danger/20 hover:bg-red-600 active:bg-red-700 disabled:bg-gray-200 disabled:text-gray-400',
  ghost:
    'text-gray-700 hover:bg-gray-50 active:bg-gray-100',
  link: 'text-primary-500 hover:text-primary-600 underline-offset-4 hover:underline p-0 h-auto font-medium',
};

const sizes = {
  sm: 'h-9 px-3.5 text-[13px] rounded-lg gap-1.5',
  md: 'h-11 px-5 text-sm rounded-lg gap-2',
  lg: 'h-12 px-6 text-[15px] rounded-xl gap-2',
  icon: 'h-10 w-10 rounded-lg',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'primary', size = 'md', loading, disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={`inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer select-none
          ${variants[variant]} ${sizes[size]}
          ${loading ? 'opacity-70 pointer-events-none' : ''}
          ${disabled ? 'cursor-not-allowed' : ''}
          ${className}`}
        {...props}
      >
        {loading && (
          <svg className="animate-spin -ml-0.5 h-4 w-4" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
