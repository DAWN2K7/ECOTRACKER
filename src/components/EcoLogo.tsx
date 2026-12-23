import React from 'react';

interface EcoLogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const EcoLogo: React.FC<EcoLogoProps> = ({
  className = '',
  showWordmark = true,
  size = 'md',
}) => {
  const iconDim = size === 'sm' ? 'h-6 w-6' : size === 'lg' ? 'h-9 w-9' : 'h-7 w-7';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDim} shrink-0`}
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" className="fill-[#1B5E3F] dark:fill-[#3FA372]" />
        <path
          d="M23.5 8.5C15.5 8.5 9.5 13 9.5 21.5C9.5 22.1 9.6 22.7 9.7 23.2C10.3 23.3 10.9 23.4 11.5 23.4C20 23.4 23.5 17.4 23.5 8.5Z"
          className="fill-[#EEF2ED] dark:fill-[#0E1410]"
        />
        <path
          d="M8.5 24.5C11.8 20.5 16.2 16 21.5 11.5"
          className="stroke-[#1B5E3F] dark:stroke-[#3FA372]"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark && (
        <span className={`font-display font-bold tracking-tight text-[#1B241E] dark:text-[#EEF2ED] ${textSize}`}>
          EcoTrack
        </span>
      )}
    </span>
  );
};
