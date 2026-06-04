import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'When — find a time that works',
  description: 'Lightweight group scheduling. No account required.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
