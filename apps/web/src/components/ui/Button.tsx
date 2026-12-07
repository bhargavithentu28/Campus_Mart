import React, { ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'glass';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles = 'inline-flex items-center justify-center font-display font-bold rounded-lg transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#D4FF00]/50 disabled:opacity-50 disabled:cursor-not-allowed select-none active:scale-[0.98]';

    const variantStyles = {
      primary: 'bg-[#D4FF00] hover:bg-[#c6ef00] text-[#0C0D10] shadow-sm border border-[#D4FF00]',
      secondary: 'bg-[#1C1E26] hover:bg-[#262934] text-[#FAFAF9] border border-[#262934]',
      outline: 'border border-[#262934] hover:border-[#D4FF00]/60 text-[#FAFAF9] bg-[#14161C] hover:bg-[#1C1E26]',
      ghost: 'text-[#8E95A5] hover:text-[#FAFAF9] hover:bg-[#1C1E26]',
      danger: 'bg-[#FF4D4D] hover:bg-[#e63e3e] text-white shadow-sm',
      glass: 'surface-panel hover:bg-[#1C1E26] text-[#FAFAF9] border border-[#262934]'
    };

    const sizeStyles = {
      sm: 'px-3 py-1.5 text-xs gap-1.5',
      md: 'px-4 py-2.5 text-sm gap-2',
      lg: 'px-6 py-3 text-base gap-2.5'
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variantStyles[variant], sizeStyles[size], className)}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin text-current" />
        ) : (
          leftIcon
        )}
        <span>{children}</span>
        {!isLoading && rightIcon}
      </button>
    );
  }
);

Button.displayName = 'Button';
