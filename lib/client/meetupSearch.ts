import { useSyncExternalStore } from 'react';

/** What is typed in the meetup search. The header holds the input and the boards hold the lists, so they share it here. */
let query = '';
const listeners = new Set<() => void>();

export function setMeetupQuery(next: string) {
  query = next;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const useMeetupQuery = () => useSyncExternalStore(subscribe, () => query, () => '');
