'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  BookMarked,
  LayoutGrid,
  Clock,
  Calendar,
  Star,
  Archive,
  Plus,
  FileText,
  Link2,
  Video,
  Bell,
  Hash,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from './ThemeToggle';
import { UserNav } from './UserNav';
import { cn } from '@/lib/utils';
import { Item, ItemType } from '@/types';
import { getReminderStatus, toDate } from '@/lib/items';
import { format } from 'date-fns';

interface SidebarProps {
  counts: {
    all: number;
    favorites: number;
    archived: number;
    byType: Record<ItemType, number>;
  };
  topTags: { tag: string; count: number }[];
  upcomingReminders: Item[];
  filterType: ItemType | 'all';
  selectedTag: string | null;
  onFilterType: (type: ItemType | 'all') => void;
  onSelectTag: (tag: string | null) => void;
  onAddClick: () => void;
  onOpenDetail?: (item: Item) => void;
}

const LIBRARY_NAV = [
  { href: '/', view: null, label: 'All Entries', icon: LayoutGrid, countKey: 'all' as const },
  { href: '/?view=timeline', view: 'timeline', label: 'Timeline', icon: Clock },
  { href: '/?view=calendar', view: 'calendar', label: 'Calendar', icon: Calendar },
  { href: '/?view=favorites', view: 'favorites', label: 'Favorites', icon: Star, countKey: 'favorites' as const },
  { href: '/?view=archived', view: 'archived', label: 'Archived', icon: Archive, countKey: 'archived' as const },
];

const TYPE_FILTERS: {
  type: ItemType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  dotClass: string;
}[] = [
  { type: 'note', label: 'Notes', icon: FileText, dotClass: 'text-emerald-600 dark:text-emerald-400' },
  { type: 'url', label: 'Links', icon: Link2, dotClass: 'text-sky-600 dark:text-sky-400' },
  { type: 'youtube', label: 'YouTube', icon: Video, dotClass: 'text-rose-600 dark:text-rose-400' },
  { type: 'reminder', label: 'Reminders', icon: Bell, dotClass: 'text-amber-600 dark:text-amber-400' },
];

export function Sidebar({
  counts,
  topTags,
  upcomingReminders,
  filterType,
  selectedTag,
  onFilterType,
  onSelectTag,
  onAddClick,
  onOpenDetail,
}: SidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentView = searchParams.get('view');

  return (
    <aside
      aria-label="Workspace sidebar"
      className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-sidebar-border bg-sidebar/85 backdrop-blur-sm min-h-screen sticky top-0 max-h-screen"
    >
      {/* Brand */}
      <div className="p-4 pb-3 flex items-center justify-between border-b border-sidebar-border/70">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs transition-transform group-hover:scale-105">
            <BookMarked className="h-4 w-4" />
          </span>
          <div className="leading-tight">
            <span className="font-display font-semibold text-base tracking-tight block">
              Dairy Manager
            </span>
            <span className="text-[11px] text-muted-foreground block">
              Personal Archive
            </span>
          </div>
        </Link>
        <ThemeToggle compact />
      </div>

      {/* Primary CTA */}
      <div className="p-4 pb-2">
        <Button
          onClick={onAddClick}
          className="w-full justify-between rounded-xl h-10 px-3.5 shadow-xs font-medium"
        >
          <span className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            New Entry
          </span>
          <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-primary-foreground/20 text-primary-foreground">
            N
          </kbd>
        </Button>
      </div>

      {/* Scrollable Nav */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-6">
        {/* Library */}
        <nav aria-label="Library views" className="space-y-1">
          <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
            Library
          </p>
          {LIBRARY_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === '/' && currentView === item.view;
            const badgeCount = item.countKey ? counts[item.countKey] : undefined;

            return (
              <Link
                key={item.href}
                href={item.href}
                scroll={false}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex items-center justify-between px-2.5 py-2 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-2xs'
                    : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground'
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={cn('h-4 w-4', isActive && 'text-primary')} />
                  <span>{item.label}</span>
                </span>
                {typeof badgeCount === 'number' && (
                  <span
                    className={cn(
                      'font-mono text-[11px] px-1.5 py-0.5 rounded-md',
                      isActive
                        ? 'bg-background/80 text-foreground'
                        : 'text-muted-foreground'
                    )}
                  >
                    {badgeCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Types */}
        <div className="space-y-1">
          <div className="flex items-center justify-between px-2.5 mb-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Collections
            </p>
            {filterType !== 'all' && (
              <button
                type="button"
                onClick={() => onFilterType('all')}
                className="text-[11px] text-primary hover:underline font-medium"
              >
                Reset
              </button>
            )}
          </div>
          {TYPE_FILTERS.map((f) => {
            const Icon = f.icon;
            const active = filterType === f.type;
            return (
              <button
                key={f.type}
                type="button"
                onClick={() => onFilterType(active ? 'all' : f.type)}
                aria-pressed={active}
                className={cn(
                  'w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-sm transition-colors',
                  active
                    ? 'bg-primary/12 text-foreground font-medium'
                    : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground'
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={cn('h-4 w-4', f.dotClass)} />
                  <span>{f.label}</span>
                </span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {counts.byType[f.type]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Tags */}
        {topTags.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Tags
              </p>
              {selectedTag && (
                <button
                  type="button"
                  onClick={() => onSelectTag(null)}
                  className="text-[11px] text-primary hover:underline font-medium"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 px-2">
              {topTags.map(({ tag, count }) => {
                const active = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => onSelectTag(active ? null : tag)}
                    aria-pressed={active}
                    className={cn(
                      'inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-colors border',
                      active
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background/60 text-muted-foreground border-border hover:text-foreground hover:border-foreground/20'
                    )}
                  >
                    <Hash className="h-3 w-3 opacity-70" />
                    <span className="truncate max-w-[110px]">{tag}</span>
                    <span className="font-mono text-[10px] opacity-70">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Upcoming Reminders */}
        {upcomingReminders.length > 0 && (
          <div className="px-2.5 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Due Soon
            </p>
            <div className="space-y-1.5">
              {upcomingReminders.slice(0, 3).map((rem) => {
                const status = getReminderStatus(rem);
                return (
                  <button
                    key={rem.id}
                    type="button"
                    onClick={() => onOpenDetail?.(rem)}
                    className="w-full text-left p-2 rounded-lg bg-background/70 border border-border/80 hover:border-primary/40 hover:bg-background transition-colors text-xs space-y-0.5 cursor-pointer"
                  >
                    <p className="font-medium truncate">{rem.title}</p>
                    <p
                      className={cn(
                        'font-mono text-[10px]',
                        status === 'overdue'
                          ? 'text-destructive font-medium'
                          : status === 'today'
                            ? 'text-amber-700 dark:text-amber-300 font-medium'
                            : 'text-muted-foreground'
                      )}
                    >
                      {status === 'overdue' ? 'Overdue · ' : status === 'today' ? 'Today · ' : ''}
                      {rem.reminderDate ? format(toDate(rem.reminderDate), 'MMM d') : 'No date'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* User Account Footer */}
      <div className="p-3 border-t border-sidebar-border/70">
        <UserNav showDetails />
      </div>
    </aside>
  );
}
