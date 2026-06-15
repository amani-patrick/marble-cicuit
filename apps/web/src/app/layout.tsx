import { Orbitron, DM_Sans } from 'next/font/google';
import type { Metadata } from 'next';
import './globals.css';

const display = Orbitron({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['500', '700', '800'],
});

const body = DM_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'Marble Circuit',
  description: 'Physics-based marble racing with parimutuel betting',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
