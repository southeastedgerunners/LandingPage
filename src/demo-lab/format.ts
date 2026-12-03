const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** How an owner reads a timestamp at a glance: "Just now", "4:12 PM", "Yesterday", "Mon", "Nov 28". */
export function whenLabel(iso: string, now: Date): string {
  const at = new Date(iso);
  const minutes = (now.getTime() - at.getTime()) / 60000;
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${Math.floor(minutes)} min ago`;
  const days = Math.round((startOfDay(now) - startOfDay(at)) / 86400000);
  if (days === 0) return time.format(at);
  if (days === 1) return 'Yesterday';
  if (days < 7) return weekday.format(at);
  return date.format(at);
}

export function dollars(amount: number) {
  return `$${amount.toLocaleString('en-US')}`;
}

/** Tomorrow as YYYY-MM-DD in the visitor's own day. */
export function tomorrow(now: Date): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** "due today", "due tomorrow" or "due Dec 5" for a YYYY-MM-DD follow-up date. */
export function dueLabel(due: string, now: Date): string {
  const [y, m, d] = due.split('-').map(Number);
  const days = Math.round((new Date(y, m - 1, d).getTime() - startOfDay(now)) / 86400000);
  if (days === 0) return 'due today';
  if (days === 1) return 'due tomorrow';
  return `due ${date.format(new Date(y, m - 1, d))}`;
}
