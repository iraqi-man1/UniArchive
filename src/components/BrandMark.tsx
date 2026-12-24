/** The logo reduced to what reads at 20 px: a sheet standing in its gold archive box. Flat, for the navigation and
 *  the title bar. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M8 2.5h8a1.3 1.3 0 0 1 1.3 1.3V12H6.7V3.8A1.3 1.3 0 0 1 8 2.5Z" fill="#fff" stroke="#0f4a31" strokeOpacity=".28" strokeWidth=".8" />
      <path d="M9 5.6h4.2" stroke="#0f4a31" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M9 8.2h6" stroke="#9db8aa" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M3.9 11.5h16.2V20a1.5 1.5 0 0 1-1.5 1.5H5.4A1.5 1.5 0 0 1 3.9 20Z" fill="var(--gold)" />
      <rect x="2.9" y="10.2" width="18.2" height="3.1" rx=".9" fill="#ffe09a" />
      <rect x="9.4" y="15.8" width="5.2" height="2" rx="1" fill="#0f4a31" />
    </svg>
  );
}
