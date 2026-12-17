import { zodResolver } from '@hookform/resolvers/zod';
import { LogIn } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { authApi } from '../../api/client/endpoints';
import { ApiError, toUserMessage } from '../../api/client/errors';
import { Button } from '../../components/ui/Button';
import { Field, Input } from '../../components/ui/Form';
import { useAuth } from '../../app/providers/AuthProvider';

const schema = z.object({
  email: z.string().trim().email('Введите корректный email'),
  password: z.string().min(8, 'Минимум 8 символов')
});

type FormValues = z.infer<typeof schema>;

export function LoginPage() {
  const { applyAuth } = useAuth();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    try {
      const auth = await authApi.login(values);
      applyAuth(auth);
      navigate('/workspaces', { replace: true });
    } catch (error) {
      setError('root', { message: error instanceof ApiError && error.code === 'INVALID_CREDENTIALS' ? 'Неверный email или пароль' : toUserMessage(error) });
    }
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit(onSubmit)}>
      <Field label="Email" error={errors.email?.message}>
        <Input autoComplete="email" type="email" {...register('email')} />
      </Field>
      <Field label="Пароль" error={errors.password?.message}>
        <Input autoComplete="current-password" type="password" {...register('password')} />
      </Field>
      {errors.root ? <p className="rounded-md border border-rose-400/40 bg-rose-950/40 p-3 text-sm text-rose-200">{errors.root.message}</p> : null}
      <Button type="submit" isLoading={isSubmitting}>
        <LogIn aria-hidden className="h-4 w-4" />
        Войти
      </Button>
      <p className="text-center text-sm text-slate-300">
        Нет аккаунта?{' '}
        <Link className="font-semibold text-cyan-200" to="/register">
          Зарегистрироваться
        </Link>
      </p>
    </form>
  );
}
