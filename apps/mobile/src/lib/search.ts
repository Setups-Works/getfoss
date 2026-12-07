import { useSyncExternalStore } from "react";

// What is typed in the search field. On Android the field lives in the floating bar and the results on
// the Search screen, so both read it from here.
let query = "";
const listeners = new Set<() => void>();
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};

export function setQuery(next: string) {
  query = next;
  listeners.forEach((f) => f());
}

export const useQuery = () => useSyncExternalStore(subscribe, () => query);
