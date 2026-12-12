'use client';

import { useMemo, useState } from 'react';
import { Item, ItemType } from '@/types';
import { ItemCard } from '@/components/items/ItemCard';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameDay,
  getDay,
} from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDayKey, ITEM_TYPE_META, toDate } from '@/lib/items';

interface CalendarViewProps {
  items: Item[];
  onAddForDate?: (date: Date) => void;
  onOpenDetail?: (item: Item) => void;
  onEdit?: (item: Item) => void;
  onRequestDelete: (item: Item) => void;
  onToggleFavorite: (id: string, favorite: boolean) => void;
  onToggleArchive: (id: string, archived: boolean) => void;
  onTagClick?: (tag: string) => void;
  onSendReminder?: (item: Item) => Promise<void>;
}

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const LEGEND_TYPES: ItemType[] = ['note', 'url', 'youtube', 'reminder'];

export function CalendarView({
  items,
  onAddForDate,
  onOpenDetail,
  onEdit,
  onRequestDelete,
  onToggleFavorite,
  onToggleArchive,
  onTagClick,
  onSendReminder,
}: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const days = useMemo(
    () => eachDayOfInterval({ start: monthStart, end: monthEnd }),
    [monthStart, monthEnd]
  );
  const startDay = getDay(monthStart);

  // Pre-index items by day key in O(N) once so rendering each calendar cell is O(1)
  const itemsByDayKey = useMemo(() => {
    const map = new Map<string, Item[]>();
    const addToMap = (key: string, item: Item) => {
      const list = map.get(key);
      if (list) {
        if (!list.some((existing) => existing.id === item.id)) {
          list.push(item);
        }
      } else {
        map.set(key, [item]);
      }
    };

    for (const item of items) {
      addToMap(formatDayKey(toDate(item.createdAt)), item);
      if (item.type === 'reminder' && item.reminderDate) {
        addToMap(formatDayKey(toDate(item.reminderDate)), item);
      }
    }
    return map;
  }, [items]);

  const selectedDayKey = formatDayKey(selectedDate);
  const selectedDateItems = itemsByDayKey.get(selectedDayKey) ?? [];

  const prevMonth = () =>
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  const nextMonth = () =>
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  const jumpToToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDate(today);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start card-enter">
      {/* Left: Month Grid */}
      <Card className="rounded-2xl border-border/90 shadow-2xs py-0">
        <CardContent className="p-4 sm:p-6 space-y-4">
          {/* Calendar Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-2xl font-semibold tracking-tight">
                {format(currentDate, 'MMMM yyyy')}
              </h2>
              <Button type="button" variant="outline" size="xs" onClick={jumpToToday}>
                Today
              </Button>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={prevMonth}
                aria-label="Previous month"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={nextMonth}
                aria-label="Next month"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Week Days Header */}
          <div className="grid grid-cols-7 gap-1 border-b pb-2">
            {WEEK_DAYS.map((day) => (
              <div
                key={day}
                className="text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Days */}
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: startDay }).map((_, i) => (
              <div key={`empty-${i}`} className="aspect-square" />
            ))}

            {days.map((day) => {
              const key = formatDayKey(day);
              const dayItems = itemsByDayKey.get(key) ?? [];
              const hasItems = dayItems.length > 0;
              const isToday = isSameDay(day, new Date());
              const isSelected = isSameDay(day, selectedDate);

              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedDate(day)}
                  aria-label={`${format(day, 'MMMM d, yyyy')}, ${dayItems.length} ${dayItems.length === 1 ? 'entry' : 'entries'}`}
                  aria-pressed={isSelected}
                  className={cn(
                    'aspect-square p-1.5 sm:p-2 flex flex-col items-start justify-between rounded-xl transition-colors text-left border',
                    isSelected
                      ? 'bg-primary/12 border-primary text-foreground ring-1 ring-primary/30'
                      : isToday
                        ? 'bg-secondary/80 border-primary/40 text-foreground'
                        : 'border-transparent hover:bg-secondary/70 hover:border-border/60'
                  )}
                >
                  <span
                    className={cn(
                      'text-xs sm:text-sm font-mono leading-none',
                      isToday && 'text-primary font-bold',
                      isSelected && 'font-bold'
                    )}
                  >
                    {format(day, 'd')}
                  </span>
                  {hasItems && (
                    <div className="flex flex-wrap items-center gap-1 w-full">
                      {dayItems.slice(0, 4).map((item) => (
                        <span
                          key={item.id}
                          className={cn(
                            'w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full',
                            ITEM_TYPE_META[item.type]?.dotClass ?? 'bg-primary'
                          )}
                        />
                      ))}
                      {dayItems.length > 4 && (
                        <span className="text-[9px] font-mono text-muted-foreground leading-none">
                          +{dayItems.length - 4}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 pt-2 border-t text-xs text-muted-foreground">
            {LEGEND_TYPES.map((type) => (
              <span key={type} className="inline-flex items-center gap-1.5">
                <span className={cn('w-2 h-2 rounded-full', ITEM_TYPE_META[type].dotClass)} />
                {ITEM_TYPE_META[type].pluralLabel}
              </span>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Right: Selected Day Inspector */}
      <aside
        aria-label="Selected day entries"
        className="rounded-2xl border border-border/90 bg-card p-5 space-y-4 lg:sticky lg:top-6"
      >
        <div className="flex items-start justify-between gap-2 border-b pb-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {isSameDay(selectedDate, new Date()) ? 'Today' : format(selectedDate, 'EEEE')}
            </p>
            <h3 className="font-display text-xl font-semibold tracking-tight">
              {format(selectedDate, 'MMMM d, yyyy')}
            </h3>
          </div>
          {onAddForDate && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onAddForDate(selectedDate)}
              className="gap-1 rounded-xl shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Remind
            </Button>
          )}
        </div>

        {selectedDateItems.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <div className="mx-auto h-10 w-10 rounded-xl bg-muted flex items-center justify-center text-muted-foreground">
              <CalendarIcon className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium">No entries on this day</p>
            <p className="text-xs text-muted-foreground">
              Select a highlighted day or schedule a reminder for {format(selectedDate, 'MMM d')}.
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
            {selectedDateItems.map((item, idx) => (
              <ItemCard
                key={item.id}
                item={item}
                index={idx}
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
        )}
      </aside>
    </div>
  );
}
