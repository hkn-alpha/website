import { readable } from "svelte/store";
import type { Category, PointEvent } from "./types";

/** An event as entered by the admin, before it is saved */
export type EventDraft = {
  name: string;
  kind: PointEvent["kind"];
  category: Category;
  mandatoryId: string | null;
  pointOptions: number[];
  opensAt: Date;
  closesAt: Date | null;
  /** Generated when saving if left empty */
  code: string;
};

const HOUR = 60 * 60 * 1000;

export const claimDeadline = (end: Date, claimWindowHours: number) =>
  new Date(end.getTime() + claimWindowHours * HOUR);

export function eventState(
  event: Pick<PointEvent, "opensAt" | "closesAt">,
  now: number
): "upcoming" | "open" | "closed" {
  if (event.opensAt.toMillis() > now) return "upcoming";
  if (event.closesAt && event.closesAt.toMillis() <= now) return "closed";
  return "open";
}

/** The current time, updated often enough to notice events opening and closing */
export const now = readable(Date.now(), (set) => {
  const timer = setInterval(() => set(Date.now()), 15_000);
  return () => clearInterval(timer);
});

/** Codes are compared exactly by the security rules, so both sides are cleaned up */
export const cleanCode = (code: string) => code.trim().toUpperCase();

// No 0/O or 1/I, which are easy to mix up when read from a slide
const CODE_CHARACTERS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/** For example "SOCIAL-7KQ4M". Random, so that codes can't be guessed. */
export function generateCode(category: Category): string {
  const random = crypto.getRandomValues(new Uint8Array(5));
  const suffix = Array.from(random, (n) => CODE_CHARACTERS[n % CODE_CHARACTERS.length]);
  return `${category.toUpperCase()}-${suffix.join("")}`;
}

/** Reads "2" or "1, 2, 3". Returns null if anything isn't a positive number. */
export function parsePoints(text: string): number[] | null {
  const parts = text.split(/[\s,;/]+/).filter(Boolean);
  const points = parts.map(Number);
  if (points.length === 0 || points.some((p) => !Number.isFinite(p) || p <= 0)) return null;
  return [...new Set(points)].sort((a, b) => a - b);
}

export const formatDate = (date: Date) =>
  date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

/** Converts to the format used by <input type="datetime-local">, in local time */
export function toDateInput(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60 * 1000);
  return local.toISOString().slice(0, 16);
}
