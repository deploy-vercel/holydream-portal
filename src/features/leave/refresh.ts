import "server-only";
import { revalidatePath } from "next/cache";

/**
 * Leave touches attendance, dashboards and the profile pages, so every change
 * refreshes the whole app tree. (Kept out of the "use server" action files:
 * those may only export async functions.)
 */
export function refreshLeave(): void {
  revalidatePath("/", "layout");
}
