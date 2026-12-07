import React, { InputHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, helperText, error, leftIcon, rightIcon, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-display font-semibold uppercase tracking-wider text-[#8E95A5]">
            {label}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute left-3.5 text-[#8E95A5] pointer-events-none flex items-center">
              {leftIcon}
            </div>
          )}

          <input
            id={inputId}
            ref={ref}
            className={cn(
              'w-full surface-input rounded-lg px-4 py-2.5 text-sm transition-all duration-200 placeholder:text-[#525866]',
              leftIcon && 'pl-10',
              rightIcon && 'pr-10',
              error && 'border-[#FF4D4D] focus:border-[#FF4D4D]',
              className
            )}
            {...props}
          />

          {rightIcon && (
            <div className="absolute right-3.5 text-[#8E95A5] flex items-center">
              {rightIcon}
            </div>
          )}
        </div>

        {error ? (
          <p className="text-xs text-[#FF4D4D] font-medium">{error}</p>
        ) : helperText ? (
          <p className="text-xs text-[#8E95A5]">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
