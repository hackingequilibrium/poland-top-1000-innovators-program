import type { HubAnnouncement } from '@/lib/hub';
import { safeHubUrl } from '@/lib/hub';
import { hubViewFromLink, isImportantUpdate, updateCategory, updateKicker, updateTimeLabel } from '@/lib/hubUpdates';
import { updateInlineParts, updateMessageBlocks } from '@/lib/hubUpdateMessage';
import { UPDATE_ICONS } from './updateIcons';
import type { HubView } from './HubShell';
import { Button } from '@/components/ui/button';

const LINK = 'font-bold text-[hsl(var(--hub-action))] underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2';
export type UpdateCardData = Pick<HubAnnouncement, 'title' | 'message' | 'category' | 'priority' | 'publish_at' | 'link_url' | 'link_label'>;
function Inline({ text }: { text: string }) {
  return updateInlineParts(text).map((part, index) => part.href
    ? <a key={index} href={part.href} target="_blank" rel="noreferrer" className={LINK}>{part.text}</a>
    : part.bold ? <strong key={index} className="font-bold text-hub-foreground">{part.text}</strong> : <span key={index}>{part.text}</span>);
}
export function HubUpdateCard({ announcement, isUnread = false, now = Date.now(), timezone = 'America/Los_Angeles', onRead, onNavigate }: {
  announcement: UpdateCardData; isUnread?: boolean; now?: number; timezone?: string; onRead?: () => void; onNavigate?: (view: HubView) => void;
}) {
  const important = isImportantUpdate(announcement);
  const category = updateCategory(announcement.category);
  const Icon = UPDATE_ICONS[category];
  const link = safeHubUrl(announcement.link_url);
  const hubView = link ? hubViewFromLink(link, window.location.hostname) : null;
  const tile = important ? 'bg-hub-accent text-[hsl(var(--hub-on-action))]' : category === 'general' ? 'bg-hub text-hub-muted' : 'bg-hub-raised text-[hsl(var(--hub-action))]';
  const kicker = important ? 'text-hub-accent' : category === 'general' ? 'text-hub-muted' : 'text-[hsl(var(--hub-action))]';
  return <article onClick={onRead} className={`flex gap-4 rounded-lg border border-hub-border bg-hub-surface p-5 sm:gap-5 sm:p-6 ${isUnread && onRead ? 'cursor-pointer' : ''}`}>
    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${tile}`}><Icon className="h-5 w-5" aria-hidden="true" /></span>
    <div className="min-w-0 flex-1">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
        {isUnread && <span className="h-2 w-2 shrink-0 rounded-full bg-hub-accent" role="img" aria-label="Unread" />}
        <span className={`font-bold ${kicker}`}>{updateKicker(announcement)}</span>
        <span className="text-hub-muted">{updateTimeLabel(announcement.publish_at, now, timezone)}</span>
      </p>
      <h3 className={`mt-1.5 text-base sm:text-lg ${isUnread ? 'font-bold' : 'font-medium'}`}>{announcement.title}</h3>
      <div className="mt-3 space-y-4 break-words text-sm leading-relaxed text-hub-muted sm:text-[15px]">
        {updateMessageBlocks(announcement.message).map((block, index) => block.ordered
          ? <ol key={index} start={block.start} className="list-decimal space-y-0 pl-5">{block.lines.map((line, i) => <li key={i} className="pl-1"><Inline text={line} /></li>)}</ol>
          : <p key={index} className="whitespace-pre-line"><Inline text={block.lines.join('\n')} /></p>)}
      </div>
      {link && <div className="mt-3 text-sm">{hubView && onNavigate
        ? <Button variant="link" className={`h-auto p-0 ${LINK}`} onClick={() => { onRead?.(); onNavigate(hubView); }}>{announcement.link_label || 'Open link'}</Button>
        : <a href={link} target="_blank" rel="noreferrer" className={LINK}>{announcement.link_label || 'Open link'}</a>}</div>}
    </div>
  </article>;
}
