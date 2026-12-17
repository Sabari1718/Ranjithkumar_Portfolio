"use client";

/**
 * Route transitions. The work is done by <ProjectTransition> (it owns the router);
 * components call these functions, which return false when the transition is not
 * available (the link then navigates normally).
 *
 * - openWork / closeWork: Home ⇄ the Selected Works page (the hero's Play button).
 * - openProject / closeProject: Selected Works ⇄ a project, with a shared element.
 */
export type Point = { x: number; y: number };

export type OpenSource = {
  /** The artwork element clicked (it is cloned and carried into the project). */
  el?: HTMLElement | null;
  /** Or its rectangle on screen and image URL. */
  rect?: DOMRect;
  src?: string;
  /** Where the press happened (the wash grows from it). */
  point?: Point;
};

type Impl = {
  open(slug: string, from?: OpenSource): void;
  close(from?: { point?: Point }): void;
  openWork(from?: { point?: Point }): void;
  closeWork(from?: { point?: Point; hash?: string }): void;
  busy(): boolean;
};
let impl: Impl | null = null;

export function registerTransition(next: Impl | null) {
  impl = next;
}

/** True while a route transition runs (further clicks are ignored, not queued). */
export function isTransitioning() {
  return impl?.busy() ?? false;
}

export function openProject(slug: string, from?: OpenSource) {
  if (!impl) return false;
  impl.open(slug, from);
  return true;
}

export function closeProject(from?: { point?: Point }) {
  if (!impl) return false;
  impl.close(from);
  return true;
}

/** Home → Selected Works, the cinematic way. */
export function openWork(from?: { point?: Point }) {
  if (!impl) return false;
  impl.openWork(from);
  return true;
}

/** Selected Works → Home, the same moves in reverse. */
export function closeWork(from?: { point?: Point; hash?: string }) {
  if (!impl) return false;
  impl.closeWork(from);
  return true;
}

/** Where the visitor was on the works page before opening a project. */
export type ReturnState = { slug: string; y: number; rails: Record<string, number> };
const KEY = "rk:return";

export function saveReturn(state: ReturnState) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
}

export function readReturn(): ReturnState | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ReturnState) : null;
  } catch {
    return null;
  }
}

/** Plain left-click without modifiers (others keep the browser's own behaviour). */
export function isPlainClick(e: { metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; button: number }) {
  return !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);
}
