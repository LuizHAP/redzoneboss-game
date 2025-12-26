import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Endzone Simulator',
  description: 'A comprehensive football manager simulation game for NFL fans',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
