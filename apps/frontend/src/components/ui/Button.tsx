import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../components/ui/cn';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  isLoading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', isLoading, children, disabled, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-55',
        variant === 'primary' && 'bg-cyan-300 text-slate-950 hover:bg-cyan-200',
        variant === 'secondary' &&
          'border border-slate-600 bg-slate-800 text-slate-50 hover:bg-slate-700',
        variant === 'ghost' && 'text-slate-100 hover:bg-slate-800',
        variant === 'danger' && 'bg-rose-400 text-slate-950 hover:bg-rose-300',
        className
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : null}
      {children}
    </button>
  )
);

Button.displayName = 'Button';
