import React, { useState } from 'react';

export type TactileVariant = 'pink' | 'yellow' | 'cream' | 'safe' | 'rose' | 'crisis';

interface TactileButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: TactileVariant;
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  selected?: boolean;
  children: React.ReactNode;
}

export function TactileButton({
  variant = 'pink',
  size = 'md',
  fullWidth = false,
  selected = false,
  className = '',
  onClick,
  children,
  ...rest
}: TactileButtonProps) {
  const [burstKey, setBurstKey] = useState(0);

  const variantClasses: Record<TactileVariant, string> = {
    pink: 'btn-3d-pink',
    yellow: 'btn-3d-yellow',
    cream: 'btn-3d-cream',
    safe: 'btn-3d-safe',
    rose: 'btn-3d-rose',
    crisis: 'btn-3d-crisis',
  };

  const sizeClasses: Record<'sm' | 'md' | 'lg', string> = {
    sm: 'min-h-[40px] px-3.5 py-2 text-xs sm:text-sm',
    md: 'min-h-[46px] px-5 py-2.5 text-sm sm:text-base',
    lg: 'min-h-[54px] px-6 py-3.5 text-base sm:text-lg',
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    setBurstKey((prev) => prev + 1);
    onClick?.(e);
  };

  return (
    <button
      type={rest.type ?? 'button'}
      onClick={handleClick}
      data-pressed={selected ? 'true' : undefined}
      className={`btn-3d overflow-hidden whitespace-nowrap shrink-0 ${variantClasses[variant]} ${sizeClasses[size]} ${
        fullWidth ? 'w-full' : ''
      } ${selected ? 'is-selected ring-2 ring-offset-2 ring-pink-400' : ''} ${className}`}
      {...rest}
    >
      {burstKey > 0 && (
        <span
          key={burstKey}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 animate-[ping_320ms_ease-out_1] rounded-2xl bg-white/35 opacity-0"
        />
      )}
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}
