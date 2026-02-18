import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

// We might not have clsx/tailwind-merge installed.
// I'll skip this file usage in my components to be safe, or just use a simple string interp.
// But commonly utils.ts is expected. I'll implement a simple one.

export function cn(...inputs: ClassValue[]) {
    // If we don't have libraries, just join
    // But let's assume we can install them or just use string concat in components
    // To be safe without dependencies:
    return inputs.filter(Boolean).join(" ");
}
