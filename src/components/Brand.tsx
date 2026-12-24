import Link from 'next/link';

export default function Brand() {
  return (
    <Link className="brand brand-lockup" href="/" aria-label="SHAPING home">
      <svg className="brand-symbol" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path d="M24 3 44 15 24 27 4 15 24 3Z" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"/>
        <path d="M4 24 24 36 44 24" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"/>
        <path d="M24 18 34 24 24 30 14 24 24 18Z" fill="currentColor"/>
      </svg>
      <span className="brand-word">SHAPING<span className="brand-period">.</span></span>
    </Link>
  );
}
