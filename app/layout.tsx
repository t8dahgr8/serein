import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import '../src/refinements.css';
import '../src/seasonal.css';

export const metadata: Metadata = {
  title: { default: 'Serein — Somewhere between dream & matter', template: '%s · Serein' },
  description: 'Explore Rosé, Christmas, and Midnight, three immersive worlds of sculptural 3D-printed objects.',
  icons: { icon: '/serein/favicon.svg' },
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head><link rel="stylesheet" href="/serein/fonts/fonts.css" /></head>
      <body>{children}</body>
    </html>
  );
}
