"use client";

import { useSyncExternalStore } from "react";

/** Tiny external store: components subscribe with selectors, animation loops read `get()`. */
export interface Store<T> {
  get(): T;
  set(patch: Partial<T> | ((s: T) => Partial<T>)): void;
  subscribe(fn: () => void): () => void;
}

export function createStore<T extends object>(initial: T): Store<T> {
  let state = initial;
  const subs = new Set<() => void>();
  return {
    get: () => state,
    set(patch) {
      const next = typeof patch === "function" ? patch(state) : patch;
      let changed = false;
      for (const k in next) {
        if (!Object.is(next[k], state[k])) {
          changed = true;
          break;
        }
      }
      if (!changed) return;
      state = { ...state, ...next };
      subs.forEach((fn) => fn());
    },
    subscribe(fn) {
      subs.add(fn);
      return () => {
        subs.delete(fn);
      };
    },
  };
}

/** Selector must return a primitive or a stable reference. */
export function useStore<T extends object, S>(store: Store<T>, selector: (s: T) => S, serverValue?: S): S {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.get()),
    () => (serverValue === undefined ? selector(store.get()) : serverValue),
  );
}

/**
 * Cursor variants. "default": lime dot and trailing ring. "play": the lime Play disc over
 * artwork. "link": the ring expands around links and buttons (magnetic). "drag": rails.
 * "close": viewers. "hidden": nothing (route transitions).
 */
export type CursorMode = "default" | "play" | "link" | "drag" | "close" | "hidden";

/** Global UI state shared across the experience. */
export const ui = createStore({
  /** The loader has finished (or was skipped): intro animations may start. */
  introDone: false,
  menuOpen: false,
  /** The hero's opening timeline reached the navigation (the nav floats in then). */
  heroSettled: false,
  /** A route transition (Play → work, project open/close) is running: pages hold their intros. */
  transitioning: false,
  /** The navigation steps out of the way during a route transition, then settles back. */
  navHidden: false,
  /** Slug of the project being opened. */
  opening: null as null | string,
  /** Set by components that can't use data-cursor attributes (e.g. during transitions). */
  cursor: null as null | { mode: CursorMode; label?: string },
});
