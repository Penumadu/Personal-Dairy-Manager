'use client';

import { Item } from '@/types';
import { ItemCard } from '@/components/items/ItemCard';
import { Button } from '@/components/ui/button';
import { BookOpen, Plus, RotateCcw, Star, Archive } from 'lucide-react';

interface ListViewProps {
  items: Item[];
  layout?: 'grid' | 'compact';
  section?: 'all' | 'favorites' | 'archived';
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

export function ListView({
  items,
  layout = 'grid',
  section = 'all',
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
}: ListViewProps) {
  if (items.length === 0) {
    const EmptyIcon =
      section === 'favorites' ? Star : section === 'archived' ? Archive : BookOpen;
    const emptyTitle = hasActiveFilters
      ? 'No matching entries'
      : section === 'favorites'
        ? 'No favorites yet'
        : section === 'archived'
          ? 'Archive is empty'
          : 'Your archive is quiet';
    const emptyDescription = hasActiveFilters
      ? 'Try adjusting your search query, type filter, or selected tag.'
      : section === 'favorites'
        ? 'Star your most important notes, links, videos, or reminders to keep them close.'
        : section === 'archived'
          ? 'Entries you archive are tucked away here out of your active workspace.'
          : 'Save your first note, link, YouTube video, or reminder to start building your personal vault.';

    return (
      <div className="flex flex-col items-center justify-center py-20 px-4 text-center rounded-2xl border border-dashed border-border bg-card/50">
        <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-4">
          <EmptyIcon className="h-7 w-7" />
        </div>
        <h2 className="font-display text-xl font-semibold tracking-tight">
          {emptyTitle}
        </h2>
        <p className="text-muted-foreground text-sm mt-1.5 max-w-sm">
          {emptyDescription}
        </p>
        <div className="mt-5 flex items-center gap-2">
          {hasActiveFilters && onClearFilters ? (
            <Button type="button" variant="outline" onClick={onClearFilters} className="gap-1.5 rounded-xl">
              <RotateCcw className="h-4 w-4" />
              Reset filters
            </Button>
          ) : (
            section === 'all' &&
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

  if (layout === 'compact') {
    return (
      <div className="flex flex-col gap-2.5 card-enter">
        {items.map((item, idx) => (
          <ItemCard
            key={item.id}
            item={item}
            index={idx}
            layout="compact"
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
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 card-enter">
      {items.map((item, idx) => (
        <ItemCard
          key={item.id}
          item={item}
          index={idx}
          layout="grid"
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
  );
}
