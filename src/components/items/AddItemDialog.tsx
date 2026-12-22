'use client';

import { useState } from 'react';
import { ItemType, ItemFormData, Item } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { CalendarIcon, X, Link2, FileText, Video, Bell, Globe } from 'lucide-react';
import { format } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Timestamp } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import {
  extractYouTubeId,
  getDomainFromUrl,
  getYouTubeThumbnailUrl,
  toDate,
} from '@/lib/items';

interface AddItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: ItemFormData) => Promise<void>;
  editingItem?: Item | null;
  defaultType?: ItemType;
  defaultReminderDate?: Date;
  suggestedTags?: string[];
}

const typeOptions: { value: ItemType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: 'note', label: 'Note', icon: FileText },
  { value: 'url', label: 'Link', icon: Link2 },
  { value: 'youtube', label: 'YouTube', icon: Video },
  { value: 'reminder', label: 'Reminder', icon: Bell },
];

export function AddItemDialog({
  open,
  onOpenChange,
  onSubmit,
  editingItem,
  defaultType = 'note',
  defaultReminderDate,
  suggestedTags = [],
}: AddItemDialogProps) {
  const formKey = editingItem
    ? `edit-${editingItem.id}-${open}`
    : `new-${defaultType}-${defaultReminderDate?.getTime() ?? 'none'}-${open}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto p-6">
        {open && (
          <AddItemForm
            key={formKey}
            editingItem={editingItem}
            defaultType={defaultType}
            defaultReminderDate={defaultReminderDate}
            suggestedTags={suggestedTags}
            onSubmit={onSubmit}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface AddItemFormProps {
  editingItem?: Item | null;
  defaultType: ItemType;
  defaultReminderDate?: Date;
  suggestedTags: string[];
  onSubmit: (data: ItemFormData) => Promise<void>;
  onCancel: () => void;
}

function AddItemForm({
  editingItem,
  defaultType,
  defaultReminderDate,
  suggestedTags,
  onSubmit,
  onCancel,
}: AddItemFormProps) {
  const isEditing = Boolean(editingItem);

  const [type, setType] = useState<ItemType>(editingItem?.type ?? defaultType);
  const [title, setTitle] = useState(editingItem?.title ?? '');
  const [content, setContent] = useState(editingItem?.content ?? '');
  const [tags, setTags] = useState<string[]>(editingItem?.tags ?? []);
  const [tagInput, setTagInput] = useState('');
  const [reminderDate, setReminderDate] = useState<Date | undefined>(() => {
    if (editingItem?.reminderDate) return toDate(editingItem.reminderDate);
    return defaultReminderDate;
  });
  const [reminderPhone, setReminderPhone] = useState(editingItem?.reminderPhone ?? '');
  const [reminderEmail, setReminderEmail] = useState(editingItem?.reminderEmail ?? '');
  const [datePopoverOpen, setDatePopoverOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const youtubePreviewThumb = type === 'youtube' && content ? getYouTubeThumbnailUrl(content) : null;
  const urlPreviewDomain = type === 'url' && content ? getDomainFromUrl(content) : null;

  const availableSuggestions = suggestedTags.filter((t) => !tags.includes(t)).slice(0, 6);

  const addTag = (rawValue?: string) => {
    const trimmed = (rawValue ?? tagInput).trim().replace(/^#/, '');
    if (trimmed && !tags.includes(trimmed)) {
      setTags((prev) => [...prev, trimmed]);
    }
    if (!rawValue) setTagInput('');
  };

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((t) => t !== tag));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const metadata: NonNullable<ItemFormData['metadata']> = {};

      if (type === 'url' && content) {
        const domain = getDomainFromUrl(content);
        if (domain) metadata.domain = domain;
      }

      if (type === 'youtube' && content) {
        const videoId = extractYouTubeId(content);
        if (videoId) {
          metadata.thumbnail = `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
        }
      }

      const pendingTag = tagInput.trim().replace(/^#/, '');
      const finalTags =
        pendingTag && !tags.includes(pendingTag) ? [...tags, pendingTag] : tags;

      const data: Partial<ItemFormData> = {
        type,
        title: title.trim(),
        content: content.trim(),
        tags: finalTags,
      };

      if (type === 'reminder') {
        if (reminderDate) {
          data.reminderDate = Timestamp.fromDate(reminderDate);
        } else if (isEditing) {
          data.reminderDate = undefined;
        }
        if (reminderPhone.trim()) {
          data.reminderPhone = reminderPhone.trim();
        } else if (isEditing) {
          data.reminderPhone = undefined;
        }
        if (reminderEmail.trim()) {
          data.reminderEmail = reminderEmail.trim();
        } else if (isEditing) {
          data.reminderEmail = undefined;
        }
      }
      if (Object.keys(metadata).length > 0) {
        data.metadata = metadata;
      }

      await onSubmit(data as ItemFormData);
      onCancel();
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <DialogHeader className="space-y-1">
        <DialogTitle className="font-display text-2xl font-semibold tracking-tight">
          {isEditing ? 'Edit Entry' : 'New Archive Entry'}
        </DialogTitle>
        <DialogDescription>
          {isEditing
            ? 'Update the details of your saved entry.'
            : 'Capture a note, bookmark, YouTube video, or reminder.'}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4 mt-2">
        {/* Type Selector */}
        <div className="space-y-2">
          <Label>Entry Type</Label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {typeOptions.map((opt) => {
              const TypeIcon = opt.icon;
              const selected = type === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setType(opt.value)}
                  aria-pressed={selected}
                  className={cn(
                    'flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium border transition-colors',
                    selected
                      ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                      : 'bg-secondary/60 text-muted-foreground border-transparent hover:border-border hover:text-foreground'
                  )}
                >
                  <TypeIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <Label htmlFor="entry-title">Title</Label>
          <Input
            id="entry-title"
            placeholder="Give it a clear, memorable title…"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        {/* Content */}
        <div className="space-y-1.5">
          <Label htmlFor="entry-content">
            {type === 'note'
              ? 'Note'
              : type === 'url'
                ? 'URL'
                : type === 'youtube'
                  ? 'YouTube URL or Video ID'
                  : 'Reminder Details'}
          </Label>
          {type === 'note' ? (
            <Textarea
              id="entry-content"
              placeholder="Write your thoughts, snippets, or reflections…"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={5}
              required
            />
          ) : (
            <Input
              id="entry-content"
              type={type === 'url' ? 'url' : 'text'}
              placeholder={
                type === 'url'
                  ? 'https://example.com/article'
                  : type === 'youtube'
                    ? 'https://youtube.com/watch?v=…'
                    : 'What do you want to be reminded about?'
              }
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />
          )}

          {/* Live previews for URL & YouTube */}
          {urlPreviewDomain && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground pt-1">
              <Globe className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              <span>Domain detected:</span>
              <span className="font-mono text-foreground">{urlPreviewDomain}</span>
            </div>
          )}

          {youtubePreviewThumb && (
            <div className="mt-2 rounded-xl overflow-hidden border bg-muted aspect-video max-h-40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={youtubePreviewThumb}
                alt="YouTube video preview"
                width={320}
                height={180}
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>

        {/* Tags */}
        <div className="space-y-2">
          <Label htmlFor="entry-tags">Tags</Label>
          <div className="flex gap-2">
            <Input
              id="entry-tags"
              placeholder="Add tag and press Enter or comma…"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault();
                  addTag();
                }
              }}
            />
            <Button type="button" variant="outline" onClick={() => addTag()}>
              Add
            </Button>
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="gap-1 pr-1">
                  #{tag}
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    aria-label={`Remove tag ${tag}`}
                    className="ml-0.5 rounded-full p-0.5 hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
          {availableSuggestions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11px] text-muted-foreground">Quick add:</span>
              {availableSuggestions.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => addTag(tag)}
                  className="text-[11px] px-2 py-0.5 rounded-md border border-dashed border-border text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors"
                >
                  +{tag}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Reminder Settings */}
        {type === 'reminder' && (
          <>
            <Separator />
            <div className="space-y-3.5">
              <p className="text-sm font-semibold">Reminder Schedule & Delivery</p>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="reminder-date">Target Date</Label>
                  {reminderDate && (
                    <button
                      type="button"
                      onClick={() => setReminderDate(undefined)}
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    >
                      Clear date
                    </button>
                  )}
                </div>
                <Popover open={datePopoverOpen} onOpenChange={setDatePopoverOpen}>
                  <PopoverTrigger
                    render={
                      <Button
                        id="reminder-date"
                        type="button"
                        variant="outline"
                        className={cn(
                          'w-full justify-start text-left font-normal',
                          !reminderDate && 'text-muted-foreground'
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {reminderDate ? format(reminderDate, 'PPP') : 'Pick a date'}
                      </Button>
                    }
                  />
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={reminderDate}
                      onSelect={(date) => {
                        setReminderDate(date);
                        setDatePopoverOpen(false);
                      }}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="reminder-email">Email (optional)</Label>
                  <Input
                    id="reminder-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={reminderEmail}
                    onChange={(e) => setReminderEmail(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="reminder-phone">SMS Phone (optional)</Label>
                  <Input
                    id="reminder-phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+1 555 123 4567"
                    value={reminderPhone}
                    onChange={(e) => setReminderPhone(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </>
        )}

        <DialogFooter className="-mx-6 -mb-6 mt-4 px-6 py-4">
          <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading
              ? isEditing
                ? 'Updating…'
                : 'Saving…'
              : isEditing
                ? 'Update Entry'
                : 'Save Entry'}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
