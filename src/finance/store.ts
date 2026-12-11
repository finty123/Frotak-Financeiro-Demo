/* Financeiro simulation storage is separate from every other FrotaK app. */
import { useSyncExternalStore } from "react";
import { seed } from "./seed";
import type { State } from "./model";

const key = "frotak-financeiro-local-v1";
function read(): State {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    if (value?.version === 1 && Array.isArray(value.state?.titles))
      return value.state as State;
  } catch {
    /* Invalid local data reopens the sample. */
  }
  return seed();
}
let data = read();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const snapshot = () => data;
window.addEventListener("storage", (event) => {
  if (event.key === key) {
    data = read();
    listeners.forEach((notify) => notify());
  }
});
function persist(next: State) {
  localStorage.setItem(key, JSON.stringify({ version: 1, state: next }));
  data = next;
  listeners.forEach((notify) => notify());
}
export function update(action: (draft: State) => void) {
  const next = structuredClone(data);
  action(next);
  persist(next);
}
export function reset() {
  persist(seed());
}
export function useFinance() {
  return useSyncExternalStore(subscribe, snapshot);
}
