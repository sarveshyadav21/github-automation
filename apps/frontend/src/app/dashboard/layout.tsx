'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    async function checkAuthStatus() {
      try {
        const user = await fetchApi('/api/auth/me');
        if (user && user.id) {
          setAuthenticated(true);
        } else {
          router.replace('/login');
        }
      } catch (err) {
        // Unauthenticated -> redirect to login
        router.replace('/login');
      } finally {
        setChecking(false);
      }
    }

    checkAuthStatus();
  }, [router]);

  if (checking) {
    return (
      <div className="min-h-screen bg-[#090d16] flex items-center justify-center text-slate-400">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-sm font-semibold text-slate-300">Verifying authentication session...</p>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return null;
  }

  return <>{children}</>;
}
