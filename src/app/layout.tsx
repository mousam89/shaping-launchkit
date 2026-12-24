import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'SHAPING — Build What’s Next', description: 'A mobile-first business operating platform.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
