import React from 'react'

/** Passport stamp with a plane. Same drawing as public/favicon.svg */
export const LogoMark: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <g transform="rotate(-9 32 32)">
      <rect x="10" y="16" width="44" height="32" rx="8" fill="none" stroke="#ff5b3d" strokeWidth="3.5" />
      <path
        transform="translate(32 32) rotate(60) scale(1.05)"
        fill="#ff5b3d"
        d="M0-12c1.300 0 2 1.600 2 3.500V-3l10 6v2.600L2 2.800V8l3 2.300v2L0 10.900l-5 1.400v-2L-2 8V2.800l-10 2.800V3l10-6v-5.500C-2-10.400-1.300-12 0-12Z"
      />
    </g>
  </svg>
)
