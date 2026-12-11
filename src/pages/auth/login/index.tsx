import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useLogin } from '@/api/auth';
import { ApiError } from '@/api/client';
import { BrandMark } from '@/components/shared/brand-mark';
import { FormField } from '@/components/shared/form-field';
import { ErrorState } from '@/components/shared/state-views';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { loginSchema, type LoginValues } from './login-schema';

/** On this page a 401 means wrong credentials, not an expired session. */
const isWrongCredentials = (error: unknown): boolean => {
  return error instanceof ApiError && error.status === 401;
};

export const LoginPage = ({ redirectTo }: { redirectTo?: string }) => {
  const login = useLogin();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { userName: '', password: '' },
  });

  const onSubmit = handleSubmit((values) =>
    login.mutate(values, { onSuccess: () => navigate({ to: redirectTo ?? '/' }) })
  );

  return (
    <Card className="mx-auto mt-10 w-full max-w-sm">
      <CardHeader>
        <BrandMark size={48} label="CodeAtlas" className="mb-2" />
        <CardTitle>Sign in</CardTitle>
        <CardDescription>Use the owner account.</CardDescription>
      </CardHeader>
      <CardContent>
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          <FormField
            id="userName"
            label="User name"
            autoComplete="username"
            error={errors.userName}
            {...register('userName')}
          />
          <FormField
            id="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            error={errors.password}
            {...register('password')}
          />
          {login.isError && isWrongCredentials(login.error) ? (
            <p role="alert" className="text-destructive text-sm">
              The user name or password is incorrect.
            </p>
          ) : null}
          {login.isError && !isWrongCredentials(login.error) ? (
            <ErrorState error={login.error} />
          ) : null}
          <Button type="submit" disabled={login.isPending}>
            {login.isPending ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
