import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Event-Driven GitHub Automation Bot',
  description: 'Production-grade full-stack GitHub automation platform with AI triage, BullMQ queue, and Slack notifications.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#090d16] text-slate-100 antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
