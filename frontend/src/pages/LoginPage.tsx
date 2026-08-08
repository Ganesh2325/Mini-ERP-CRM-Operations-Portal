import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { Button, Card, FieldError, Input, Label } from '../components/ui';

const schema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

type FormValues = z.infer<typeof schema>;

function EyeIcon({ open }: { open: boolean }) {
  if (open) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M3 3l18 18" />
        <path d="M10.6 10.6a2 2 0 002.8 2.8" />
        <path d="M9.9 5.1A9.8 9.8 0 0112 5c5 0 9.3 3.1 10.7 7.5a11.4 11.4 0 01-1.7 3.1" />
        <path d="M6.1 6.1A11.5 11.5 0 001.3 12.5C2.7 16.9 7 20 12 20a9.8 9.8 0 005.1-1.4" />
      </svg>
    );
  }

  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M1.3 12.5C2.7 8.1 7 5 12 5s9.3 3.1 10.7 7.5C21.3 16.9 17 20 12 20S2.7 16.9 1.3 12.5z" />
      <circle cx="12" cy="12.5" r="3" />
    </svg>
  );
}

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: 'sales@example.com', password: 'Sales@123' },
  });

  if (isAuthenticated) return <Navigate to="/" replace />;

  const onSubmit = async (values: FormValues) => {
    try {
      await login(values.email, values.password);
      toast.success('Login successful');
      navigate('/');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Login failed');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="text-sm font-bold tracking-[0.2em] text-brand-700">MINI ERP + CRM</div>
          <h1 className="mt-2 text-3xl font-semibold text-ink-900">Operations Portal</h1>
          <p className="mt-2 text-sm text-ink-500">Sign in to manage customers, inventory, and sales challans.</p>
        </div>
        <Card>
          <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
            <div>
              <Label>Email</Label>
              <Input type="email" autoComplete="username" {...register('email')} />
              <FieldError message={errors.email?.message} />
            </div>
            <div>
              <Label>Password</Label>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="pr-10"
                  {...register('password')}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-ink-500 hover:text-brand-700"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <EyeIcon open={showPassword} />
                </button>
              </div>
              <FieldError message={errors.password?.message} />
            </div>
            <Button className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>
          <div className="mt-5 rounded-lg bg-brand-50 p-3 text-xs text-brand-800">
            <div className="font-semibold">Demo credentials</div>
            <div className="mt-1 space-y-0.5">
              <div>admin@example.com / Admin@123</div>
              <div>sales@example.com / Sales@123</div>
              <div>warehouse@example.com / Warehouse@123</div>
              <div>accounts@example.com / Accounts@123</div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
