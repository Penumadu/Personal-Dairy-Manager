'use client';

import { useState } from 'react';
import { Item } from '@/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { toast } from 'sonner';
import {
  Bell,
  Calendar,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Link2,
  Mail,
  Pencil,
  Phone,
  Send,
  Star,
  Trash2,
  Video,
  Archive,
  ArchiveRestore,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  toDate,
  getSafeHttpUrl,
  getYouTubeWatchUrl,
  getYouTubeThumbnailUrl,
  getReminderStatus,
  ITEM_TYPE_META,
} from '@/lib/items';

interface ItemDetailDialogProps {
  item: Item | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: (item: Item) => void;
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

export function ItemDetailDialog({
  item,
  open,
  onOpenChange,
  onEdit,
  onRequestDelete,
  onToggleFavorite,
  onToggleArchive,
  onTagClick,
  onSendReminder,
}: ItemDetailDialogProps) {
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);

  if (!item) return null;

  const meta = ITEM_TYPE_META[item.type];
  const Icon = TYPE_ICONS[item.type];
  const externalUrl =
    item.type === 'youtube'
      ? getYouTubeWatchUrl(item.content)
      : item.type === 'url'
        ? getSafeHttpUrl(item.content)
        : null;
  const thumbnail =
    item.type === 'youtube'
      ? item.metadata?.thumbnail || getYouTubeThumbnailUrl(item.content)
      : null;
  const reminderStatus = getReminderStatus(item);

  const handleCopy = async () => {
    const textToCopy = externalUrl ?? item.content;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error('Could not copy to clipboard');
    }
  };

  const handleSend = async () => {
    if (!onSendReminder || sending) return;
    setSending(true);
    try {
      await onSendReminder(item);
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[88vh] overflow-y-auto p-6 gap-5">
        <DialogHeader className="space-y-2 pr-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium', meta.pillClass)}>
              <Icon className="h-3.5 w-3.5" />
              {meta.label}
            </span>
            <span className="text-xs font-mono text-muted-foreground">
              Created {format(toDate(item.createdAt), 'MMM d, yyyy · h:mm a')}
            </span>
          </div>
          <DialogTitle className="font-display text-2xl font-semibold leading-snug tracking-tight">
            {item.title}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Detailed view of your saved {meta.label.toLowerCase()} entry.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {item.type === 'youtube' && thumbnail && (
            <a
              href={externalUrl ?? '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="block relative aspect-video rounded-xl overflow-hidden bg-muted ring-1 ring-border group"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbnail}
                alt={`Video thumbnail for ${item.title}`}
                width={480}
                height={270}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/25 group-hover:bg-black/15 transition-colors flex items-center justify-center">
                <span className="px-4 py-2 rounded-full bg-background/95 text-sm font-medium inline-flex items-center gap-2 shadow-md">
                  <ExternalLink className="h-4 w-4 text-rose-600" />
                  Watch on YouTube
                </span>
              </div>
            </a>
          )}

          {item.type === 'url' && (
            <div className="rounded-xl border bg-secondary/50 p-3.5 flex items-center justify-between gap-3">
              {externalUrl ? (
                <a
                  href={externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-mono text-primary hover:underline break-all flex items-center gap-2"
                >
                  <ExternalLink className="h-4 w-4 shrink-0" />
                  <span>{externalUrl}</span>
                </a>
              ) : (
                <span className="text-sm font-mono text-muted-foreground break-all">{item.content}</span>
              )}
              <Button type="button" variant="outline" size="sm" onClick={handleCopy} className="shrink-0 gap-1.5">
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
          )}

          {item.type === 'note' && (
            <div className="rounded-xl bg-secondary/40 border border-border/70 p-4 max-h-[45vh] overflow-y-auto">
              <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground/90 max-w-prose">
                {item.content}
              </p>
            </div>
          )}

          {item.type === 'reminder' && (
            <div className="rounded-xl border bg-secondary/40 p-4 space-y-3">
              {item.content && (
                <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">
                  {item.content}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-1 border-t border-border/60">
                {item.reminderDate && (
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <Calendar className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    {format(toDate(item.reminderDate), 'EEEE, MMMM d, yyyy')}
                    {reminderStatus === 'sent' && ' (Sent)'}
                  </span>
                )}
                {item.reminderEmail && (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5" />
                    {item.reminderEmail}
                  </span>
                )}
                {item.reminderPhone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" />
                    {item.reminderPhone}
                  </span>
                )}
              </div>
              {(item.reminderEmail || item.reminderPhone) && onSendReminder && (
                <div className="pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant={item.reminderSent ? 'outline' : 'default'}
                    onClick={handleSend}
                    disabled={sending}
                    className="gap-1.5"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {sending ? 'Sending reminder…' : item.reminderSent ? 'Resend reminder' : 'Send reminder now'}
                  </Button>
                </div>
              )}
            </div>
          )}

          {item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {item.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    onTagClick?.(tag);
                    onOpenChange(false);
                  }}
                  className="inline-flex items-center rounded-md bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground hover:bg-primary/15 hover:text-primary transition-colors cursor-pointer"
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </div>

        <DialogFooter className="-mx-6 -mb-6 px-6 py-4 flex-wrap sm:justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onToggleFavorite(item.id, !item.favorite)}
              className={cn('gap-1.5', item.favorite && 'text-amber-600 border-amber-500/40')}
            >
              <Star className={cn('h-3.5 w-3.5', item.favorite && 'fill-amber-500 text-amber-500')} />
              {item.favorite ? 'Favorited' : 'Favorite'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onToggleArchive(item.id, !item.archived);
                onOpenChange(false);
              }}
              className="gap-1.5"
            >
              {item.archived ? <ArchiveRestore className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
              {item.archived ? 'Restore' : 'Archive'}
            </Button>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                onOpenChange(false);
                onRequestDelete(item);
              }}
              className="gap-1.5"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                onOpenChange(false);
                onEdit(item);
              }}
              className="gap-1.5"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
