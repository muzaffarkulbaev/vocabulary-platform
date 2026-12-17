import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { authApi } from '../../api/client/endpoints';
import { ApiError, toUserMessage } from '../../api/client/errors';
import { useAuth } from '../../app/providers/AuthProvider';
import { Button } from '../../components/ui/Button';
import { Field, Input } from '../../components/ui/Form';

const schema = z
  .object({
    fullName: z.string().trim().min(1, 'Введите имя').max(120),
    email: z.string().trim().email('Введите корректный email'),
    password: z.string().min(8, 'Минимум 8 символов').max(256),
    confirmPassword: z.string().min(8, 'Повторите пароль'),
    code: z.string().regex(/^[0-9]{6}$/u, 'Введите 6 цифр').optional().or(z.literal(''))
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Пароли не совпадают'
  });

type FormValues = z.infer<typeof schema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const { applyAuth } = useAuth();
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: FormValues) {
    try {
      if (!verificationEmail) {
        const result = await authApi.register({
          name: values.fullName,
          email: values.email,
          password: values.password
        });
        if ('accessToken' in result) {
          applyAuth(result);
          navigate('/workspaces', { replace: true });
          return;
        }
        setVerificationEmail(values.email);
        return;
      }
      if (!values.code) {
        setError('code', { message: 'Введите 6 цифр' });
        return;
      }
      const auth = await authApi.verifyRegistration({
        email: verificationEmail,
        code: values.code
      });
      applyAuth(auth);
      navigate('/workspaces', { replace: true });
    } catch (error) {
      setError('root', {
        message: toUserMessage(error)
      });
    }
  }

  async function resendCode() {
    if (!verificationEmail) return;
    try {
      await authApi.resendRegistrationOtp({ email: verificationEmail });
    } catch (error) {
      setError('root', {
        message: error instanceof ApiError && error.status === 429 ? 'Код уже был отправлен недавно' : toUserMessage(error)
      });
    }
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit(onSubmit)}>
      <Field label="Имя" error={errors.fullName?.message}>
        <Input autoComplete="name" {...register('fullName')} />
      </Field>
      <Field label="Email" error={errors.email?.message}>
        <Input autoComplete="email" type="email" {...register('email')} />
      </Field>
      {!verificationEmail ? (
        <>
          <Field label="Пароль" error={errors.password?.message}>
            <Input autoComplete="new-password" type="password" {...register('password')} />
          </Field>
          <Field label="Повторите пароль" error={errors.confirmPassword?.message}>
            <Input autoComplete="new-password" type="password" {...register('confirmPassword')} />
          </Field>
        </>
      ) : (
        <Field label="Код подтверждения" error={errors.code?.message}>
          <Input autoComplete="one-time-code" inputMode="numeric" maxLength={6} {...register('code')} />
        </Field>
      )}
      {errors.root ? <p className="rounded-md border border-rose-400/40 bg-rose-950/40 p-3 text-sm text-rose-200">{errors.root.message}</p> : null}
      <Button type="submit" isLoading={isSubmitting}>
        <UserPlus aria-hidden className="h-4 w-4" />
        {verificationEmail ? 'Подтвердить аккаунт' : 'Создать аккаунт'}
      </Button>
      {verificationEmail ? (
        <Button type="button" variant="secondary" onClick={resendCode}>
          Отправить код ещё раз
        </Button>
      ) : null}
      <p className="text-center text-sm text-slate-300">
        Уже есть аккаунт?{' '}
        <Link className="font-semibold text-cyan-200" to="/login">
          Войти
        </Link>
      </p>
    </form>
  );
}
