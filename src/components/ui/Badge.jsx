import React from 'react';

export function Badge({
  children,
  variant = 'neutral', // 'critical' | 'action' | 'safe' | 'missed' | 'neutral' | 'lime' | 'role'
  role = null, // 'Admin' | 'Manager' | 'Finance' | 'HR' | 'Viewer'
  dot = true,
  size = 'sm', // 'xs' | 'sm' | 'md'
  className = ''
}) {
  const sizeStyles = {
    xs: 'px-2 py-0.5 text-[10px] gap-1.5',
    sm: 'px-2.5 py-0.5 text-xs gap-1.5',
    md: 'px-3 py-1 text-xs gap-2'
  };

  // Muted, desaturated semantic palette with small dots
  const variantStyles = {
    critical: {
      wrap: 'bg-rose-50 text-rose-800 border border-rose-200/60',
      dot: 'bg-rose-500'
    },
    action: {
      wrap: 'bg-amber-50 text-amber-800 border border-amber-200/60',
      dot: 'bg-amber-500'
    },
    safe: {
      wrap: 'bg-emerald-50 text-emerald-800 border border-emerald-200/60',
      dot: 'bg-emerald-500'
    },
    missed: {
      wrap: 'bg-slate-50 text-slate-700 border border-slate-200',
      dot: 'bg-slate-400'
    },
    neutral: {
      wrap: 'bg-zinc-100 text-zinc-700 border border-zinc-200/60',
      dot: 'bg-zinc-400'
    },
    lime: {
      wrap: 'bg-[#C9F31D]/15 text-[#3F6212] border border-[#C9F31D]/40 font-semibold',
      dot: 'bg-[#84CC16]'
    }
  };

  // Dedicated role badge styling
  const roleStyles = {
    Admin: {
      wrap: 'bg-[#0A0A0B] text-white border border-zinc-800 font-semibold',
      dot: 'bg-[#C9F31D]'
    },
    Manager: {
      wrap: 'bg-indigo-50 text-indigo-700 border border-indigo-200/70',
      dot: 'bg-indigo-500'
    },
    Finance: {
      wrap: 'bg-emerald-50 text-emerald-700 border border-emerald-200/70',
      dot: 'bg-emerald-500'
    },
    HR: {
      wrap: 'bg-purple-50 text-purple-700 border border-purple-200/70',
      dot: 'bg-purple-500'
    },
    Viewer: {
      wrap: 'bg-zinc-100 text-zinc-600 border border-zinc-200',
      dot: 'bg-zinc-400'
    }
  };

  let active = variantStyles[variant] || variantStyles.neutral;
  if (role && roleStyles[role]) {
    active = roleStyles[role];
  }

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium leading-none whitespace-nowrap select-none ${
        sizeStyles[size]
      } ${active.wrap} ${className}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${active.dot}`} />}
      <span>{children || role}</span>
    </span>
  );
}
