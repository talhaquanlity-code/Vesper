import React from 'react';

export function Avatar({
  name = 'User',
  src = null,
  initials = null,
  size = 'md', // 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  status = null, // 'online' | 'offline' | 'busy'
  variant = 'default', // 'default' | 'lime' | 'dark'
  className = ''
}) {
  const sizeStyles = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-9 h-9 text-xs',
    lg: 'w-11 h-11 text-sm font-semibold',
    xl: 'w-16 h-16 text-lg font-bold'
  };

  const variantStyles = {
    default: 'bg-zinc-100 text-zinc-800 border border-zinc-200/80',
    lime: 'bg-[#C9F31D] text-[#0A0A0B] border border-[#C9F31D] font-bold',
    dark: 'bg-[#0A0A0B] text-white border border-zinc-800'
  };

  const getInitials = (n) => {
    if (initials) return initials;
    if (!n) return 'U';
    const parts = n.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return n.slice(0, 2).toUpperCase();
  };

  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 rounded-full select-none ${className}`}>
      {src ? (
        <img
          src={src}
          alt={name}
          className={`rounded-full object-cover ${sizeStyles[size]}`}
        />
      ) : (
        <div
          className={`rounded-full flex items-center justify-center font-medium ${sizeStyles[size]} ${variantStyles[variant]}`}
        >
          {getInitials(name)}
        </div>
      )}

      {status && (
        <span
          className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
            status === 'online'
              ? 'bg-emerald-500'
              : status === 'busy'
              ? 'bg-rose-500'
              : 'bg-zinc-400'
          }`}
        />
      )}
    </div>
  );
}
