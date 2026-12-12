'use client';

import { useAuthContext } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

function DashboardLoadingShell() {
  return (
    <div className="min-h-screen flex bg-background paper-canvas">
      <div className="hidden lg:flex lg:w-64 border-r border-border p-4 flex-col gap-4 bg-sidebar/60">
        <Skeleton className="h-10 w-full rounded-xl" />
        <Skeleton className="h-10 w-full rounded-xl" />
        <div className="space-y-2 mt-4">
          <Skeleton className="h-8 w-full rounded-lg" />
          <Skeleton className="h-8 w-full rounded-lg" />
          <Skeleton className="h-8 w-full rounded-lg" />
          <Skeleton className="h-8 w-full rounded-lg" />
        </div>
      </div>
      <div className="flex-1 p-6 lg:p-10 max-w-6xl mx-auto w-full space-y-6">
        <Skeleton className="h-10 w-56 rounded-lg" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuthContext();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return <DashboardLoadingShell />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background paper-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-primary focus:text-primary-foreground focus:shadow-md text-sm font-medium"
      >
        Skip to main content
      </a>
      <Suspense fallback={<DashboardLoadingShell />}>{children}</Suspense>
    </div>
  );
}
