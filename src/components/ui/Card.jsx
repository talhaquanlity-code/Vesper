import React from 'react';

export function Card({
  children,
  className = '',
  title,
  subtitle,
  action,
  headerBorder = false,
  padding = 'default', // 'none' | 'sm' | 'default' | 'lg'
  ...props
}) {
  const paddingStyles = {
    none: 'p-0',
    sm: 'p-4',
    default: 'p-5 md:p-6',
    lg: 'p-6 md:p-8'
  };

  const hasHeader = title || subtitle || action;

  return (
    <div
      className={`bg-white rounded-2xl border border-zinc-200/80 shadow-2xs relative ${
        hasHeader && headerBorder ? '' : paddingStyles[padding]
      } ${className}`}
      {...props}
    >
      {hasHeader && (
        <div
          className={`flex items-center justify-between gap-4 ${
            headerBorder
              ? `border-b border-zinc-100 ${padding === 'sm' ? 'p-4' : 'px-5 py-4 md:px-6'}`
              : 'mb-4 md:mb-5'
          }`}
        >
          <div>
            {title && (
              <h3 className="text-sm md:text-base font-semibold text-zinc-900 tracking-tight m-0">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-xs text-zinc-500 m-0 mt-0.5 font-normal">
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}

      {hasHeader && headerBorder ? (
        <div className={paddingStyles[padding]}>{children}</div>
      ) : (
        children
      )}
    </div>
  );
}
