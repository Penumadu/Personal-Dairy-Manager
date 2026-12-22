'use client';

import { useMemo } from 'react';
import { Item } from '@/types';
import { ItemCard } from '@/components/items/ItemCard';
import { Button } from '@/components/ui/button';
import { format, isToday, isYesterday } from 'date-fns';
import { Clock, Plus, RotateCcw } from 'lucide-react';
import { formatDayKey, toDate } from '@/lib/items';

interface TimelineViewProps {
  items: Item[];
  sortOrder?: 'newest' | 'oldest' | 'title';
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
  onAddClick?: () => void;
  onOpenDetail?: (item: Item) => void;
  onEdit?: (item: Item) => void;
  onRequestDelete: (item: Item) => void;
  onToggleFavorite: (id: string, favorite: boolean) => void;
  onToggleArchive: (id: string, archived: boolean) => void;
  onTagClick?: (tag: string) => void;
  onSendReminder?: (item: Item) => Promise<void>;
}

function getTimelineDateHeading(dateKey: string): { primary: string; secondary: string } {
  const date = new Date(`${dateKey}T12:00:00`);
  if (isToday(date)) {
    return { primary: 'Today', secondary: format(date, 'EEEE, MMMM d') };
  }
  if (isYesterday(date)) {
    return { primary: 'Yesterday', secondary: format(date, 'EEEE, MMMM d') };
  }
  return {
    primary: format(date, 'MMMM d, yyyy'),
    secondary: format(date, 'EEEE'),
  };
}

export function TimelineView({
  items,
  sortOrder = 'newest',
  hasActiveFilters = false,
  onClearFilters,
  onAddClick,
  onOpenDetail,
  onEdit,
  onRequestDelete,
  onToggleFavorite,
  onToggleArchive,
  onTagClick,
  onSendReminder,
}: TimelineViewProps) {
  const groupedSections = useMemo(() => {
    const groups = new Map<string, Item[]>();
    for (const item of items) {
      const key = formatDayKey(toDate(item.createdAt));
      const existing = groups.get(key);
      if (existing) {
        existing.push(item);
      } else {
        groups.set(key, [item]);
      }
    }
    const sorted = Array.from(groups.entries()).sort((a, b) =>
      sortOrder === 'oldest' ? a[0].localeCompare(b[0]) : b[0].localeCompare(a[0])
    );
    const sections: { dateKey: string; dayItems: Item[]; startIndex: number }[] = [];
    let offset = 0;
    for (const [dateKey, dayItems] of sorted) {
      sections.push({ dateKey, dayItems, startIndex: offset });
      offset += dayItems.length;
    }
    return sections;
  }, [items, sortOrder]);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-4 text-center rounded-2xl border border-dashed border-border bg-card/50">
        <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4">
          <Clock className="h-7 w-7" />
        </div>
        <h2 className="font-display text-xl font-semibold tracking-tight">
          {hasActiveFilters ? 'No matching timeline entries' : 'No timeline entries'}
        </h2>
        <p className="text-muted-foreground text-sm mt-1.5 max-w-sm">
          {hasActiveFilters
            ? 'Try adjusting your search query, type filter, or selected tag.'
            : 'Entries appear chronologically here as you capture them.'}
        </p>
        <div className="mt-5 flex items-center gap-2">
          {hasActiveFilters && onClearFilters ? (
            <Button type="button" variant="outline" onClick={onClearFilters} className="gap-1.5 rounded-xl">
              <RotateCcw className="h-4 w-4" />
              Reset filters
            </Button>
          ) : (
            onAddClick && (
              <Button type="button" onClick={onAddClick} className="gap-1.5 rounded-xl">
                <Plus className="h-4 w-4" />
                Create your first entry
              </Button>
            )
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative pl-6 sm:pl-8 space-y-10 border-l-2 border-border/80 ml-2.5 sm:ml-3 card-enter">
      {groupedSections.map(({ dateKey, dayItems, startIndex }) => {
        const heading = getTimelineDateHeading(dateKey);

        return (
          <section key={dateKey} className="relative space-y-4">
            {/* Timeline dot */}
            <span
              aria-hidden="true"
              className="absolute -left-[31px] sm:-left-[39px] top-1.5 h-3.5 w-3.5 rounded-full bg-primary ring-4 ring-background"
            />

            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1">
              <div className="flex items-baseline gap-2.5">
                <h2 className="font-display text-xl font-semibold tracking-tight">
                  {heading.primary}
                </h2>
                <span className="text-xs text-muted-foreground font-medium">
                  {heading.secondary}
                </span>
              </div>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">
                {dayItems.length} {dayItems.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {dayItems.map((item, idx) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  index={startIndex + idx}
                  onOpenDetail={onOpenDetail}
                  onEdit={onEdit}
                  onRequestDelete={onRequestDelete}
                  onToggleFavorite={onToggleFavorite}
                  onToggleArchive={onToggleArchive}
                  onTagClick={onTagClick}
                  onSendReminder={onSendReminder}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
