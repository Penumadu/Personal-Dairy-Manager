'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { BookMarked, List, Calendar, Clock, Star, Archive, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from './ThemeToggle';
import { UserNav } from './UserNav';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/', view: null, label: 'All', icon: List },
  { href: '/?view=timeline', view: 'timeline', label: 'Timeline', icon: Clock },
  { href: '/?view=calendar', view: 'calendar', label: 'Calendar', icon: Calendar },
  { href: '/?view=favorites', view: 'favorites', label: 'Favorites', icon: Star },
  { href: '/?view=archived', view: 'archived', label: 'Archived', icon: Archive },
];

interface HeaderProps {
  onAddClick?: () => void;
}

export function Header({ onAddClick }: HeaderProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentView = searchParams.get('view');

  return (
    <header className="lg:hidden sticky top-0 z-40 w-full border-b bg-background/85 backdrop-blur-md">
      <div className="flex h-14 items-center justify-between px-4 gap-2">
        <Link href="/" className="flex items-center gap-2 shrink-0 group">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/12 text-primary">
            <BookMarked className="h-4 w-4" />
          </span>
          <span className="font-display font-semibold text-lg tracking-tight">
            Dairy
          </span>
        </Link>

        <div className="flex items-center gap-1.5">
          {onAddClick && (
            <Button size="sm" onClick={onAddClick} className="gap-1.5 rounded-full px-3 h-8">
              <Plus className="h-3.5 w-3.5" />
              <span>New</span>
            </Button>
          )}
          <ThemeToggle compact />
          <UserNav />
        </div>
      </div>

      <nav
        aria-label="Mobile sections"
        className="flex items-center gap-1 px-3 pb-2.5 overflow-x-auto scrollbar-none"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === '/' && currentView === item.view;

          return (
            <Link
              key={item.href}
              href={item.href}
              scroll={false}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full whitespace-nowrap transition-colors min-h-8',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              )}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
