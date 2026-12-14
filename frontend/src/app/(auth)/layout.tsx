export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-primary-850 flex items-center justify-center relative">
      <div className="absolute inset-0 bg-gradient-to-br from-primary-850 via-primary-800 to-primary-700 opacity-90" />
      <div className="relative z-10 w-full max-w-md mx-4">
        {children}
      </div>
    </div>
  );
}
