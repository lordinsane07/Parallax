import { clsx, type ClassValue } from "clsx";

/**
 * Merges CSS class names, filtering out falsy values.
 * Lightweight alternative to tailwind-merge for conditional classes.
 */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}
