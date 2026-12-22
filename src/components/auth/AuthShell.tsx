'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthContext } from '@/context/AuthContext';
import { BookMarked, FileText, Link2, Bell, Video } from 'lucide-react';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const { user, loading } = useAuthContext();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.replace('/');
    }
  }, [user, loading, router]);

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background paper-canvas">
      {/* Left Editorial Showcase */}
      <div className="hidden lg:flex flex-col justify-between p-10 xl:p-14 border-r border-border/80 bg-sidebar/70 relative overflow-hidden">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <BookMarked className="h-4 w-4" />
          </span>
          <span className="font-display font-semibold text-lg tracking-tight">
            Personal Dairy Manager
          </span>
        </div>

        <div className="space-y-8 max-w-md my-auto">
          <div className="space-y-3">
            <p className="font-mono text-xs uppercase tracking-widest text-primary font-semibold">
              Personal Knowledge Vault
            </p>
            <h2 className="font-display text-4xl xl:text-5xl font-semibold leading-[1.12] tracking-tight text-balance">
              A quiet desk for notes, links, videos &amp; reminders.
            </h2>
            <p className="text-muted-foreground text-base leading-relaxed">
              Capture fleeting thoughts, save articles and YouTube talks, and schedule timely SMS or email nudges — all synced in real time.
            </p>
          </div>

          {/* Preview Cards */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-2 border-l-4 border-l-emerald-500/70">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium type-pill-note">
                <FileText className="h-3 w-3" />
                Note
              </span>
              <p className="font-display font-semibold text-sm">Weekend reading list</p>
              <p className="text-xs text-muted-foreground line-clamp-2">
                Notes on designing calm software and fast local-first interfaces…
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-2 border-l-4 border-l-amber-500/70">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium type-pill-reminder">
                <Bell className="h-3 w-3" />
                Reminder
              </span>
              <p className="font-display font-semibold text-sm">Dentist checkup</p>
              <p className="text-xs font-mono text-muted-foreground">SMS &amp; Email ready</p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-2 border-l-4 border-l-sky-500/70">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium type-pill-url">
                <Link2 className="h-3 w-3" />
                Link
              </span>
              <p className="font-display font-semibold text-sm">CSS Content Visibility</p>
              <p className="text-xs font-mono text-primary truncate">web.dev</p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs space-y-2 border-l-4 border-l-rose-500/70">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium type-pill-youtube">
                <Video className="h-3 w-3" />
                YouTube
              </span>
              <p className="font-display font-semibold text-sm">Architecture deep dive</p>
              <p className="text-xs font-mono text-muted-foreground">youtube.com</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Private by default · User-isolated Cloudflare D1 storage
        </p>
      </div>

      {/* Right Auth Form Column */}
      <div className="flex flex-col p-6 sm:p-10">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="flex items-center gap-2 lg:hidden">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <BookMarked className="h-4 w-4" />
            </span>
            <span className="font-display font-semibold text-base">Dairy Manager</span>
          </div>
          <ThemeToggle compact />
        </div>

        <main className="flex-1 flex items-center justify-center py-8">
          <div className="w-full max-w-sm space-y-6 page-enter">
            <div className="space-y-1.5">
              <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
              <p className="text-sm text-muted-foreground">{subtitle}</p>
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export function GoogleMark() {
  return (
    <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
      />
      <path
        fill="currentColor"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="currentColor"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="currentColor"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}
