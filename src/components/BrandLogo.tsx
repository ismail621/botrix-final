import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  subtitle?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showSubtitle = true,
  subtitle = 'ROBOTICS & AI',
}) => {
  const dims = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${dims} rounded-full p-[2px] bg-botrix-gradient shadow-glow-sm shrink-0`}
      >
        <img
          src="/assets/botrix-logo.jpg"
          alt="Botrix Robotics & AI"
          className="w-full h-full rounded-full object-cover bg-white"
        />
      </div>
      <div className="leading-none">
        <div className={`${textSize} font-extrabold tracking-tight flex items-center`}>
          <span className="text-slate-900 dark:text-white">Botri</span>
          <span className="text-botrix-gradient">x</span>
        </div>
        {showSubtitle && (
          <div className="text-[10px] tracking-[0.22em] font-semibold text-slate-500 dark:text-botrix-cyan/80 mt-0.5">
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
};
