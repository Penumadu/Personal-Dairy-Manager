'use client';

import { memo, useState } from 'react';
import { Item } from '@/types';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { format } from 'date-fns';
import { toast } from 'sonner';
import {
  Link2,
  FileText,
  Video,
  Bell,
  Star,
  Archive,
  Trash2,
  MoreVertical,
  ExternalLink,
  ArchiveRestore,
  Copy,
  Check,
  Send,
  Pencil,
  Mail,
  Phone,
  Play,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  toDate,
  getSafeHttpUrl,
  getYouTubeWatchUrl,
  getYouTubeThumbnailUrl,
  getDomainFromUrl,
  getReminderStatus,
  ITEM_TYPE_META,
} from '@/lib/items';

export interface ItemCardProps {
  item: Item;
  index?: number;
  layout?: 'grid' | 'compact';
  onOpenDetail?: (item: Item) => void;
  onEdit?: (item: Item) => void;
  onRequestDelete: (item: Item) => void;
  onToggleFavorite: (id: string, favorite: boolean) => void;
  onToggleArchive: (id: string, archived: boolean) => void;
  onTagClick?: (tag: string) => void;
  onSendReminder?: (item: Item) => Promise<void>;
}

const TYPE_ICONS = {
  url: Link2,
  note: FileText,
  youtube: Video,
  reminder: Bell,
};

const REMINDER_BADGE_STYLES = {
  sent: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  today: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/35',
  overdue: 'bg-destructive/12 text-destructive border-destructive/30',
  upcoming: 'bg-muted text-muted-foreground border-border',
};

const REMINDER_STATUS_LABEL = {
  sent: 'Sent',
  today: 'Due today',
  overdue: 'Overdue',
  upcoming: 'Scheduled',
};

export const ItemCard = memo(function ItemCard({
  item,
  index = 0,
  layout = 'grid',
  onOpenDetail,
  onEdit,
  onRequestDelete,
  onToggleFavorite,
  onToggleArchive,
  onTagClick,
  onSendReminder,
}: ItemCardProps) {
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);

  const meta = ITEM_TYPE_META[item.type];
  const Icon = TYPE_ICONS[item.type];

  const externalUrl =
    item.type === 'youtube'
      ? getYouTubeWatchUrl(item.content)
      : item.type === 'url'
        ? getSafeHttpUrl(item.content)
        : null;

  const domain =
    item.type === 'url'
      ? item.metadata?.domain || getDomainFromUrl(item.content)
      : item.type === 'youtube'
        ? 'youtube.com'
        : null;

  const thumbnail =
    item.type === 'youtube'
      ? item.metadata?.thumbnail || getYouTubeThumbnailUrl(item.content)
      : null;

  const reminderStatus = getReminderStatus(item);

  const handleCopyUrl = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!externalUrl) return;
    try {
      await navigator.clipboard.writeText(externalUrl);
      setCopied(true);
      toast.success('Link copied to clipboard');
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error('Could not copy link');
    }
  };

  const handleSendReminder = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onSendReminder || sending) return;
    setSending(true);
    try {
      await onSendReminder(item);
    } finally {
      setSending(false);
    }
  };

  if (layout === 'compact') {
    return (
      <article
        onClick={() => onOpenDetail?.(item)}
        className={cn(
          'group flex items-center gap-3 px-4 py-3 rounded-xl border bg-card card-hover border-l-4',
          meta.accentBorderClass,
          item.favorite && 'ring-1 ring-primary/35',
          onOpenDetail && 'cursor-pointer',
          index >= 10 && 'card-deferred'
        )}
      >
        <span className={cn('shrink-0 p-2 rounded-lg', meta.pillClass)} aria-hidden="true">
          <Icon className="h-4 w-4" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenDetail?.(item);
              }}
              className="font-display font-semibold text-base tracking-tight truncate text-left hover:text-primary transition-colors cursor-pointer"
            >
              {item.title}
            </button>
            {domain && (
              <span className="hidden sm:inline-block font-mono text-[11px] text-muted-foreground shrink-0">
                {domain}
              </span>
            )}
            {item.type === 'reminder' && reminderStatus && (
              <Badge
                variant="outline"
                className={cn('hidden sm:inline-flex text-[10px] font-medium border shrink-0', REMINDER_BADGE_STYLES[reminderStatus])}
              >
                {REMINDER_STATUS_LABEL[reminderStatus]}
                {item.reminderDate ? ` · ${format(toDate(item.reminderDate), 'MMM d')}` : ''}
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground truncate mt-0.5">{item.content}</p>
        </div>

        <div className="hidden md:flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
          {item.tags.slice(0, 2).map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onTagClick?.(tag)}
              className="text-[11px] px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground hover:bg-primary/15 transition-colors cursor-pointer"
            >
              #{tag}
            </button>
          ))}
        </div>

        <time
          dateTime={toDate(item.createdAt).toISOString()}
          className="hidden sm:block font-mono text-[11px] text-muted-foreground shrink-0"
        >
          {format(toDate(item.createdAt), 'MMM d')}
        </time>

        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          {externalUrl && (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${item.title} in new tab`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={cn(
              'h-8 w-8',
              item.favorite ? 'text-amber-500' : 'text-muted-foreground hover:text-foreground'
            )}
            onClick={() => onToggleFavorite(item.id, !item.favorite)}
            aria-label={item.favorite ? `Remove ${item.title} from favorites` : `Favorite ${item.title}`}
            aria-pressed={item.favorite}
          >
            <Star className={cn('h-3.5 w-3.5', item.favorite && 'fill-amber-500')} />
          </Button>
          <CardActionsMenu
            item={item}
            onEdit={onEdit}
            onToggleArchive={onToggleArchive}
            onRequestDelete={onRequestDelete}
          />
        </div>
      </article>
    );
  }

  return (
    <article
      onClick={() => onOpenDetail?.(item)}
      className={cn(
        'h-full rounded-2xl',
        index >= 6 && 'card-deferred'
      )}
    >
      <Card
        className={cn(
          'group relative h-full flex flex-col card-hover border border-border/90 bg-card overflow-hidden shadow-2xs rounded-2xl border-l-4 py-0 gap-0',
          meta.accentBorderClass,
          item.favorite && 'ring-1 ring-primary/35 border-primary/40',
          onOpenDetail && 'cursor-pointer'
        )}
      >
        <CardHeader className="pb-2.5 pt-4 px-5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className={cn('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium shrink-0', meta.pillClass)}>
                <Icon className="h-3 w-3" />
                {meta.label}
              </span>
              <time
                dateTime={toDate(item.createdAt).toISOString()}
                className="font-mono text-[11px] text-muted-foreground truncate"
              >
                {format(toDate(item.createdAt), 'MMM d, yyyy')}
              </time>
            </div>

            <div
              className="flex items-center gap-0.5 shrink-0 -mr-1.5 -mt-1"
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={cn(
                  'h-7 w-7 rounded-lg transition-opacity',
                  item.favorite
                    ? 'opacity-100 text-amber-500'
                    : 'opacity-70 sm:opacity-50 group-hover:opacity-100 group-focus-within:opacity-100 text-muted-foreground hover:text-foreground'
                )}
                onClick={() => onToggleFavorite(item.id, !item.favorite)}
                aria-label={item.favorite ? `Remove ${item.title} from favorites` : `Favorite ${item.title}`}
                aria-pressed={item.favorite}
              >
                <Star className={cn('h-3.5 w-3.5', item.favorite && 'fill-amber-500')} />
              </Button>

              <CardActionsMenu
                item={item}
                onEdit={onEdit}
                onToggleArchive={onToggleArchive}
                onRequestDelete={onRequestDelete}
              />
            </div>
          </div>

          <h3 className="font-display font-semibold text-lg leading-snug tracking-tight mt-2">
            {onOpenDetail ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenDetail(item);
                }}
                className="text-left line-clamp-2 group-hover:text-primary transition-colors cursor-pointer rounded-sm"
              >
                {item.title}
              </button>
            ) : (
              <span className="line-clamp-2">{item.title}</span>
            )}
          </h3>
        </CardHeader>

        <CardContent className="pt-0 px-5 pb-4 flex-1 flex flex-col gap-3">
          {/* YouTube thumbnail */}
          {item.type === 'youtube' && thumbnail && (
            <a
              href={externalUrl ?? '#'}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              aria-label={`Watch ${item.title} on YouTube`}
              className="relative aspect-video rounded-xl overflow-hidden bg-muted block w-full group/thumb ring-1 ring-border/70"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbnail}
                alt={`Video thumbnail for ${item.title}`}
                width={320}
                height={180}
                loading={index < 6 ? 'eager' : 'lazy'}
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-300 group-hover/thumb:scale-103"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover/thumb:bg-black/15 transition-colors">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-background/90 text-rose-600 shadow-md transition-transform group-hover/thumb:scale-110">
                  <Play className="h-5 w-5 fill-current ml-0.5" />
                </span>
              </div>
            </a>
          )}

          {/* URL card content */}
          {item.type === 'url' && (
            <div
              className="flex items-center justify-between gap-2 rounded-xl bg-secondary/70 border border-border/70 px-3 py-2"
              onClick={(e) => e.stopPropagation()}
            >
              {externalUrl ? (
                <a
                  href={externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-xs font-mono text-primary hover:underline min-w-0 flex-1"
                >
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{domain || item.content}</span>
                </a>
              ) : (
                <span className="text-xs font-mono text-muted-foreground truncate flex-1">
                  {item.content}
                </span>
              )}
              {externalUrl && (
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  aria-label="Copy link"
                  className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-background/80 transition-colors shrink-0"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              )}
            </div>
          )}

          {/* Note content */}
          {item.type === 'note' && (
            <p className="text-sm line-clamp-3 text-muted-foreground leading-relaxed text-pretty">
              {item.content}
            </p>
          )}

          {/* Reminder content */}
          {item.type === 'reminder' && (
            <div className="space-y-2.5">
              {item.content && (
                <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                  {item.content}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                {reminderStatus && (
                  <Badge
                    variant="outline"
                    className={cn('text-[11px] font-medium border', REMINDER_BADGE_STYLES[reminderStatus])}
                  >
                    <Bell className="h-3 w-3 mr-1" />
                    {REMINDER_STATUS_LABEL[reminderStatus]}
                    {item.reminderDate ? ` · ${format(toDate(item.reminderDate), 'MMM d')}` : ''}
                  </Badge>
                )}
                {item.reminderEmail && (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] text-muted-foreground px-1.5 py-0.5 rounded bg-muted/70"
                    title={item.reminderEmail}
                  >
                    <Mail className="h-3 w-3" />
                  </span>
                )}
                {item.reminderPhone && (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] text-muted-foreground px-1.5 py-0.5 rounded bg-muted/70"
                    title={item.reminderPhone}
                  >
                    <Phone className="h-3 w-3" />
                  </span>
                )}
                {(item.reminderEmail || item.reminderPhone) && !item.reminderSent && onSendReminder && (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    disabled={sending}
                    onClick={handleSendReminder}
                    className="ml-auto h-6 text-[11px] gap-1"
                  >
                    <Send className="h-3 w-3" />
                    {sending ? 'Sending…' : 'Send now'}
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Tags */}
          {item.tags.length > 0 && (
            <div
              className="flex flex-wrap gap-1.5 mt-auto pt-1"
              onClick={(e) => e.stopPropagation()}
            >
              {item.tags.slice(0, 4).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onTagClick?.(tag)}
                  className="inline-flex items-center rounded-md bg-secondary/80 px-2 py-0.5 text-[11px] font-medium text-secondary-foreground hover:bg-primary/15 hover:text-primary transition-colors"
                >
                  #{tag}
                </button>
              ))}
              {item.tags.length > 4 && (
                <span className="text-[11px] text-muted-foreground self-center font-mono">
                  +{item.tags.length - 4}
                </span>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </article>
  );
});

function CardActionsMenu({
  item,
  onEdit,
  onToggleArchive,
  onRequestDelete,
}: {
  item: Item;
  onEdit?: (item: Item) => void;
  onToggleArchive: (id: string, archived: boolean) => void;
  onRequestDelete: (item: Item) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`More actions for ${item.title}`}
            className="h-7 w-7 rounded-lg opacity-70 sm:opacity-50 group-hover:opacity-100 group-focus-within:opacity-100 text-muted-foreground hover:text-foreground transition-opacity"
          >
            <MoreVertical className="h-3.5 w-3.5" />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-40">
        {onEdit && (
          <DropdownMenuItem onClick={() => onEdit(item)}>
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => onToggleArchive(item.id, !item.archived)}>
          {item.archived ? (
            <>
              <ArchiveRestore className="mr-2 h-4 w-4" />
              Restore
            </>
          ) : (
            <>
              <Archive className="mr-2 h-4 w-4" />
              Archive
            </>
          )}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => onRequestDelete(item)}
        >
          <Trash2 className="mr-2 h-4 w-4" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
