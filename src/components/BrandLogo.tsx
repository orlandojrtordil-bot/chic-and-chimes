import React from 'react';

interface BrandLogoProps {
  subtitle?: string;
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  subtitle = 'BOUTIQUE RETAIL MANAGEMENT SYSTEM',
  compact = false,
}) => {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B94A3B] text-white shadow-sm">
        <span className="font-serif-display text-base font-bold tracking-tight">C&amp;C</span>
      </div>
      <div className="min-w-0">
        <div className="font-serif-display text-lg font-bold leading-tight text-white truncate">
          Chic &amp; Chimes
        </div>
        {!compact && (
          <div className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#D8C7C3] truncate">
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
};
