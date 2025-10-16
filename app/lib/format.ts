export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: value % 1 === 0 ? 0 : 2
  }).format(value);
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric'
  }).format(new Date(date));
}

export function relativeStatus(date: string): 'overdue' | 'today' | 'upcoming' {
  const target = new Date(date);
  const now = new Date();
  target.setHours(0, 0, 0, 0);
  now.setHours(0, 0, 0, 0);
  if (target.getTime() < now.getTime()) {
    return 'overdue';
  }
  if (target.getTime() === now.getTime()) {
    return 'today';
  }
  return 'upcoming';
}
