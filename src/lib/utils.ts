import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { naira, shortDate } from "./format";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Formats a fee in Naira, or a neutral placeholder when management hasn't set one. */
export function formatFee(amount: number | null | undefined) {
  return amount == null ? "Fee to be announced" : naira(amount);
}

export function formatDate(iso: string | null | undefined) {
  return shortDate(iso) || "To be announced";
}
