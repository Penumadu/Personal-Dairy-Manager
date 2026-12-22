'use client';

import {
  useState,
  useMemo,
  useCallback,
  useDeferredValue,
  useEffect,
  useRef,
} from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthContext } from '@/context/AuthContext';
import { useItems } from '@/hooks/useItems';
import { Item, ItemFormData, ItemType, ViewMode } from '@/types';
import { Header } from '@/components/layout/Header';
import { Sidebar } from '@/components/layout/Sidebar';
import { ListView } from '@/components/views/ListView';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Plus,
  Search,
  LayoutGrid,
  Rows3,
  Clock,
  Calendar,
  X,
  ArrowUpDown,
  FileText,
  Link2,
  Video,
  Bell,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toDate } from '@/lib/items';

const TimelineView = dynamic(
  () => import('@/components/views/TimelineView').then((m) => m.TimelineView),
  {
    loading: () => <ViewSkeleton />,
  }
);

const CalendarView = dynamic(
  () => import('@/components/views/CalendarView').then((m) => m.CalendarView),
  {
    loading: () => <ViewSkeleton />,
  }
);

const AddItemDialog = dynamic(
  () => import('@/components/items/AddItemDialog').then((m) => m.AddItemDialog),
  { ssr: false }
);

const ItemDetailDialog = dynamic(
  () => import('@/components/items/ItemDetailDialog').then((m) => m.ItemDetailDialog),
  { ssr: false }
);

type SortOption = 'newest' | 'oldest' | 'title';

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Newest first',
  oldest: 'Oldest first',
  title: 'Title (A–Z)',
};

function ViewSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-44 w-full rounded-2xl" />
      ))}
    </div>
  );
}

const VIEW_TABS: {
  value: ViewMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: 'list', label: 'Grid', icon: LayoutGrid },
  { value: 'timeline', label: 'Timeline', icon: Clock },
  { value: 'calendar', label: 'Calendar', icon: Calendar },
];

const QUICK_TYPE_PILLS: {
  value: ItemType | 'all';
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
}[] = [
  { value: 'all', label: 'All' },
  { value: 'note', label: 'Notes', icon: FileText },
  { value: 'url', label: 'Links', icon: Link2 },
  { value: 'youtube', label: 'YouTube', icon: Video },
  { value: 'reminder', label: 'Reminders', icon: Bell },
];

export default function DashboardPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuthContext();

  const [filterType, setFilterType] = useState<ItemType | 'all'>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [listLayout, setListLayout] = useState<'grid' | 'compact'>('grid');

  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [dialogDefaultType, setDialogDefaultType] = useState<ItemType>('note');
  const [dialogDefaultDate, setDialogDefaultDate] = useState<Date | undefined>();

  const [detailItemId, setDetailItemId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Item | null>(null);
  const [deleting, setDeleting] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const viewParam = searchParams.get('view');
  const viewMode: ViewMode =
    viewParam === 'timeline'
      ? 'timeline'
      : viewParam === 'calendar'
        ? 'calendar'
        : 'list';
  const isFavorites = viewParam === 'favorites';
  const isArchived = viewParam === 'archived';

  const {
    items: allItems,
    loading,
    addItem,
    editItem,
    removeItem,
    toggleItemFavorite,
    toggleItemArchive,
    sendReminderNow,
  } = useItems(user?.uid || null);

  // Keyboard shortcuts: Cmd/Ctrl+K or '/' focuses search, 'n' opens New Entry
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (isEditable || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (
        e.key.toLowerCase() === 'n' &&
        !showAddDialog &&
        !detailItemId &&
        !pendingDelete
      ) {
        e.preventDefault();
        setEditingItem(null);
        setDialogDefaultType('note');
        setDialogDefaultDate(undefined);
        setShowAddDialog(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAddDialog, detailItemId, pendingDelete]);

  // Derived library stats, top tags, and upcoming reminders (computed once per items change)
  const { counts, topTags, upcomingReminders } = useMemo(() => {
    const activeItems = allItems.filter((item) => !item.archived);
    const byType: Record<ItemType, number> = {
      note: 0,
      url: 0,
      youtube: 0,
      reminder: 0,
    };
    const tagFrequency = new Map<string, number>();

    let favoritesCount = 0;
    let archivedCount = 0;

    for (const item of allItems) {
      if (item.archived) {
        archivedCount += 1;
        continue;
      }
      if (item.favorite) favoritesCount += 1;
      byType[item.type] += 1;

      for (const tag of item.tags ?? []) {
        tagFrequency.set(tag, (tagFrequency.get(tag) ?? 0) + 1);
      }
    }

    const sortedTags = Array.from(tagFrequency.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const reminders = activeItems
      .filter((item) => item.type === 'reminder' && !item.reminderSent && item.reminderDate)
      .sort((a, b) => toDate(a.reminderDate).getTime() - toDate(b.reminderDate).getTime());

    return {
      counts: {
        all: activeItems.length,
        favorites: favoritesCount,
        archived: archivedCount,
        byType,
      },
      topTags: sortedTags,
      upcomingReminders: reminders,
    };
  }, [allItems]);

  // Client-side filtered & sorted items (0ms instant response)
  const filteredItems = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();

    const filtered = allItems.filter((item) => {
      if (isArchived) {
        if (!item.archived) return false;
      } else {
        if (item.archived) return false;
      }

      if (isFavorites && !item.favorite) return false;
      if (filterType !== 'all' && item.type !== filterType) return false;
      if (selectedTag && !item.tags.includes(selectedTag)) return false;

      if (q) {
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesContent = item.content.toLowerCase().includes(q);
        const matchesTag = item.tags.some((t) => t.toLowerCase().includes(q));
        if (!matchesTitle && !matchesContent && !matchesTag) return false;
      }

      return true;
    });

    if (sortBy === 'newest') return filtered;

    return [...filtered].sort((a, b) => {
      if (sortBy === 'oldest') {
        return toDate(a.createdAt).getTime() - toDate(b.createdAt).getTime();
      }
      return a.title.localeCompare(b.title);
    });
  }, [allItems, isArchived, isFavorites, filterType, selectedTag, deferredSearch, sortBy]);

  const detailItem = useMemo(
    () => (detailItemId ? allItems.find((i) => i.id === detailItemId) ?? null : null),
    [allItems, detailItemId]
  );

  const pageMeta = useMemo(() => {
    if (isFavorites) {
      return {
        title: 'Favorites',
        subtitle: 'Starred notes, links, and videos you return to most.',
      };
    }
    if (isArchived) {
      return {
        title: 'Archive',
        subtitle: 'Entries set aside out of your active workspace.',
      };
    }
    if (viewMode === 'timeline') {
      return {
        title: 'Timeline',
        subtitle: 'A chronological stream of everything you captured.',
      };
    }
    if (viewMode === 'calendar') {
      return {
        title: 'Calendar',
        subtitle: 'Browse entries by creation date and scheduled reminders.',
      };
    }
    return {
      title: 'All Entries',
      subtitle: 'Your personal archive of notes, bookmarks, videos, and reminders.',
    };
  }, [isFavorites, isArchived, viewMode]);

  const openNewDialog = useCallback((type: ItemType = 'note', date?: Date) => {
    setEditingItem(null);
    setDialogDefaultType(type);
    setDialogDefaultDate(date);
    setShowAddDialog(true);
  }, []);

  const handleEdit = useCallback((item: Item) => {
    setEditingItem(item);
    setDialogDefaultType(item.type);
    setDialogDefaultDate(undefined);
    setShowAddDialog(true);
  }, []);

  const handleOpenDetail = useCallback((item: Item) => {
    setDetailItemId(item.id);
  }, []);

  const handleSubmit = useCallback(
    async (data: ItemFormData) => {
      if (editingItem) {
        await editItem(editingItem.id, data);
        setEditingItem(null);
      } else {
        await addItem(data);
      }
    },
    [editingItem, editItem, addItem]
  );

  const handleDialogOpenChange = useCallback((open: boolean) => {
    setShowAddDialog(open);
    if (!open) {
      setEditingItem(null);
      setDialogDefaultDate(undefined);
    }
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await removeItem(pendingDelete.id);
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  }, [pendingDelete, removeItem]);

  const handleClearFilters = useCallback(() => {
    setSearchQuery('');
    setFilterType('all');
    setSelectedTag(null);
  }, []);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || filterType !== 'all' || Boolean(selectedTag);
  const showToolbar = viewMode !== 'calendar';

  return (
    <div className="flex-1 flex flex-col lg:flex-row">
      <Sidebar
        counts={counts}
        topTags={topTags}
        upcomingReminders={upcomingReminders}
        filterType={filterType}
        selectedTag={selectedTag}
        onFilterType={setFilterType}
        onSelectTag={setSelectedTag}
        onAddClick={() => openNewDialog('note')}
        onOpenDetail={handleOpenDetail}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header onAddClick={() => openNewDialog('note')} />

        <main
          id="main-content"
          className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6 page-enter"
        >
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-end justify-between border-b border-border/70 pb-5">
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <h1 className="font-display font-semibold text-3xl sm:text-4xl tracking-tight">
                  {pageMeta.title}
                </h1>
                {!loading && (
                  <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-secondary text-muted-foreground border border-border/70">
                    {filteredItems.length}
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground">{pageMeta.subtitle}</p>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
              {!isFavorites && !isArchived && (
                <div
                  role="tablist"
                  aria-label="View mode"
                  className="inline-flex gap-1 bg-secondary/70 p-1 rounded-xl border border-border/70"
                >
                  {VIEW_TABS.map((tab) => {
                    const TabIcon = tab.icon;
                    const isActive = viewMode === tab.value;
                    return (
                      <button
                        key={tab.value}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => {
                          const url = tab.value === 'list' ? '/' : `/?view=${tab.value}`;
                          router.push(url, { scroll: false });
                        }}
                        className={cn(
                          'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors rounded-lg',
                          isActive
                            ? 'bg-background shadow-2xs text-foreground'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                      >
                        <TabIcon className="h-3.5 w-3.5" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <Button
                type="button"
                onClick={() => openNewDialog('note')}
                className="hidden lg:inline-flex gap-1.5 rounded-xl px-4 h-9 shadow-2xs"
              >
                <Plus className="h-4 w-4" />
                <span>Add Entry</span>
              </Button>
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          {showToolbar && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <Input
                    ref={searchInputRef}
                    type="search"
                    aria-label="Search archive entries"
                    placeholder="Search titles, notes, URLs, or tags…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape' && searchQuery) {
                        setSearchQuery('');
                      }
                    }}
                    className="h-10 pl-10 pr-16 rounded-xl bg-card border-border/90"
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <kbd className="hidden sm:inline-flex items-center gap-0.5 absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                      /
                    </kbd>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Select
                    items={SORT_LABELS}
                    value={sortBy}
                    onValueChange={(v) => setSortBy(v as SortOption)}
                  >
                    <SelectTrigger
                      aria-label="Sort entries"
                      className="data-[size=default]:h-10 w-[150px] rounded-xl bg-card border-border/90"
                    >
                      <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground mr-1.5" />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="newest">{SORT_LABELS.newest}</SelectItem>
                      <SelectItem value="oldest">{SORT_LABELS.oldest}</SelectItem>
                      <SelectItem value="title">{SORT_LABELS.title}</SelectItem>
                    </SelectContent>
                  </Select>

                  {(viewMode === 'list' || isFavorites || isArchived) && (
                    <div
                      role="group"
                      aria-label="Card density"
                      className="inline-flex items-center bg-card border border-border/90 rounded-xl p-1 h-10"
                    >
                      <button
                        type="button"
                        onClick={() => setListLayout('grid')}
                        aria-label="Grid layout"
                        aria-pressed={listLayout === 'grid'}
                        className={cn(
                          'p-1.5 rounded-lg transition-colors',
                          listLayout === 'grid'
                            ? 'bg-secondary text-foreground'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                      >
                        <LayoutGrid className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setListLayout('compact')}
                        aria-label="Compact list layout"
                        aria-pressed={listLayout === 'compact'}
                        className={cn(
                          'p-1.5 rounded-lg transition-colors',
                          listLayout === 'compact'
                            ? 'bg-secondary text-foreground'
                            : 'text-muted-foreground hover:text-foreground'
                        )}
                      >
                        <Rows3 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Type Filter Pills + Active Tag Chip */}
              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_TYPE_PILLS.map((pill) => {
                  const PillIcon = pill.icon;
                  const active = filterType === pill.value;
                  return (
                    <button
                      key={pill.value}
                      type="button"
                      onClick={() => setFilterType(pill.value)}
                      aria-pressed={active}
                      className={cn(
                        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-colors',
                        active
                          ? 'bg-foreground text-background border-foreground'
                          : 'bg-card/80 text-muted-foreground border-border/80 hover:text-foreground hover:border-foreground/25'
                      )}
                    >
                      {PillIcon && <PillIcon className="h-3 w-3" />}
                      <span>{pill.label}</span>
                    </button>
                  );
                })}

                {selectedTag && (
                  <button
                    type="button"
                    onClick={() => setSelectedTag(null)}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-primary/15 text-primary border border-primary/30 hover:bg-primary/20 transition-colors ml-auto sm:ml-2"
                  >
                    <span>Tag: #{selectedTag}</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Active filter indicator for Calendar view */}
          {!showToolbar && hasActiveFilters && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/5 px-3.5 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
                <span className="font-medium text-foreground">Active filters:</span>
                {filterType !== 'all' && (
                  <span className="px-2 py-0.5 rounded-full bg-background border border-border text-foreground capitalize">
                    {filterType}
                  </span>
                )}
                {selectedTag && (
                  <span className="px-2 py-0.5 rounded-full bg-background border border-border text-foreground">
                    #{selectedTag}
                  </span>
                )}
                {searchQuery.trim() && (
                  <span className="px-2 py-0.5 rounded-full bg-background border border-border text-foreground">
                    &ldquo;{searchQuery.trim()}&rdquo;
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleClearFilters}
                className="text-primary hover:underline font-medium cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          )}

          {/* Loading State */}
          {loading && <ViewSkeleton />}

          {/* Views */}
          {!loading && (
            <>
              {(viewMode === 'list' || isFavorites || isArchived) && (
                <ListView
                  items={filteredItems}
                  layout={listLayout}
                  section={isFavorites ? 'favorites' : isArchived ? 'archived' : 'all'}
                  hasActiveFilters={hasActiveFilters}
                  onClearFilters={handleClearFilters}
                  onAddClick={() => openNewDialog('note')}
                  onOpenDetail={handleOpenDetail}
                  onEdit={handleEdit}
                  onRequestDelete={setPendingDelete}
                  onToggleFavorite={toggleItemFavorite}
                  onToggleArchive={toggleItemArchive}
                  onTagClick={setSelectedTag}
                  onSendReminder={sendReminderNow}
                />
              )}

              {viewMode === 'timeline' && !isFavorites && !isArchived && (
                <TimelineView
                  items={filteredItems}
                  sortOrder={sortBy}
                  hasActiveFilters={hasActiveFilters}
                  onClearFilters={handleClearFilters}
                  onAddClick={() => openNewDialog('note')}
                  onOpenDetail={handleOpenDetail}
                  onEdit={handleEdit}
                  onRequestDelete={setPendingDelete}
                  onToggleFavorite={toggleItemFavorite}
                  onToggleArchive={toggleItemArchive}
                  onTagClick={setSelectedTag}
                  onSendReminder={sendReminderNow}
                />
              )}

              {viewMode === 'calendar' && !isFavorites && !isArchived && (
                <CalendarView
                  items={filteredItems}
                  onAddForDate={(date) => openNewDialog('reminder', date)}
                  onOpenDetail={handleOpenDetail}
                  onEdit={handleEdit}
                  onRequestDelete={setPendingDelete}
                  onToggleFavorite={toggleItemFavorite}
                  onToggleArchive={toggleItemArchive}
                  onTagClick={setSelectedTag}
                  onSendReminder={sendReminderNow}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Add / Edit Dialog (dynamically loaded) */}
      {showAddDialog && (
        <AddItemDialog
          open={showAddDialog}
          onOpenChange={handleDialogOpenChange}
          onSubmit={handleSubmit}
          editingItem={editingItem}
          defaultType={dialogDefaultType}
          defaultReminderDate={dialogDefaultDate}
          suggestedTags={topTags.map((t) => t.tag)}
        />
      )}

      {/* Detail / Reader Dialog (dynamically loaded) */}
      {detailItem && (
        <ItemDetailDialog
          item={detailItem}
          open={Boolean(detailItem)}
          onOpenChange={(open) => {
            if (!open) setDetailItemId(null);
          }}
          onEdit={handleEdit}
          onRequestDelete={setPendingDelete}
          onToggleFavorite={toggleItemFavorite}
          onToggleArchive={toggleItemArchive}
          onTagClick={setSelectedTag}
          onSendReminder={sendReminderNow}
        />
      )}

      {/* Single Shared Delete Confirmation Dialog */}
      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open && !deleting) setPendingDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete entry permanently?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{pendingDelete?.title}&rdquo; will be removed from your archive. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleting}
            >
              {deleting ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
