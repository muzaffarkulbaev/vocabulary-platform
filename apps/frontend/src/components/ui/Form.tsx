import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cn } from './cn';

export function Field({
  label,
  error,
  children
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-2 text-sm text-slate-200">
      <span className="font-medium">{label}</span>
      {children}
      {error ? (
        <span className="text-sm text-rose-300" role="alert">
          {error}
        </span>
      ) : null}
    </label>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        'min-h-11 rounded-md border border-slate-600 bg-slate-950/50 px-3 py-2 text-slate-50 placeholder:text-slate-500',
        props.className
      )}
    />
  );
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        'min-h-24 rounded-md border border-slate-600 bg-slate-950/50 px-3 py-2 text-slate-50 placeholder:text-slate-500',
        props.className
      )}
    />
  );
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn(
        'min-h-11 rounded-md border border-slate-600 bg-slate-950/50 px-3 py-2 text-slate-50',
        props.className
      )}
    />
  );
}
