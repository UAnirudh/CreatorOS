import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { nanoid } from 'nanoid';
import {
  format,
  formatDistanceToNow,
  isToday,
  isYesterday,
  isThisWeek,
} from 'date-fns';

/**
 * Merge Tailwind classes with clsx for conditional class composition.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Format a date into a human-readable string.
 * Returns relative labels for recent dates, absolute for older ones.
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;

  if (isToday(d)) {
    return format(d, "'Today at' h:mm a");
  }
  if (isYesterday(d)) {
    return format(d, "'Yesterday at' h:mm a");
  }
  if (isThisWeek(d)) {
    return format(d, "EEEE 'at' h:mm a");
  }
  return format(d, 'MMM d, yyyy');
}

/**
 * Format a date as a relative time string (e.g. "3 hours ago").
 */
export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return formatDistanceToNow(d, { addSuffix: true });
}

/**
 * Truncate a string to a maximum length, appending an ellipsis if truncated.
 */
export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) {
    return str;
  }
  return str.slice(0, maxLength - 1).trimEnd() + '…';
}

/**
 * Generate a unique ID using nanoid.
 * @param size - Length of the ID (default 21)
 */
export function generateId(size?: number): string {
  return nanoid(size);
}
