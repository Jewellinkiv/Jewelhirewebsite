import { schedule } from "./_lib/shows/page.mjs";
export function onRequestGet() {
  return schedule();
}
export const onRequestHead = onRequestGet;
