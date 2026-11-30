import React from 'react';
import { motion } from 'framer-motion';

export function Button({
  children,
  variant = 'secondary', // 'primary' | 'secondary' | 'dark' | 'ghost' | 'danger'
  size = 'md', // 'xs' | 'sm' | 'md' | 'lg'
  icon: Icon,
  iconRight: IconRight,
  isLoading = false,
  disabled = false,
  className = '',
  onClick,
  type = 'button',
  ...props
}) {
  const baseStyles = 'inline-flex items-center justify-center select-none transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed font-medium rounded-full';

  const sizeStyles = {
    xs: 'h-7 px-2.5 text-xs gap-1.5',
    sm: 'h-8 px-3 text-xs gap-1.5',
    md: 'h-9 px-4 text-sm gap-2',
    lg: 'h-11 px-5 text-sm gap-2.5 font-semibold'
  };

  const variantStyles = {
    primary: 'bg-[#C9F31D] text-[#0A0A0B] hover:bg-[#B5DE18] active:scale-[0.98] shadow-xs font-semibold',
    secondary: 'bg-white text-zinc-900 border border-zinc-200 hover:bg-zinc-50 hover:border-zinc-300 shadow-2xs active:bg-zinc-100',
    dark: 'bg-[#0A0A0B] text-white hover:bg-zinc-800 active:bg-zinc-900 shadow-xs font-medium',
    ghost: 'bg-transparent text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100/80 active:bg-zinc-200/60',
    danger: 'bg-rose-50 text-rose-700 border border-rose-200/80 hover:bg-rose-100 hover:border-rose-300'
  };

  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled || isLoading}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {isLoading ? (
        <svg className="animate-spin h-3.5 w-3.5 text-current" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      ) : (
        <>
          {Icon && <Icon size={size === 'xs' ? 12 : size === 'sm' ? 14 : 16} strokeWidth={2} className="shrink-0" />}
          <span>{children}</span>
          {IconRight && <IconRight size={size === 'xs' ? 12 : size === 'sm' ? 14 : 16} strokeWidth={2} className="shrink-0" />}
        </>
      )}
    </motion.button>
  );
}
