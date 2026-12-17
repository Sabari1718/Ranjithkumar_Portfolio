"use client";

/**
 * Real loading progress for the intro. Components register the work the first screen
 * depends on (fonts, hero images, the WebGL scene); the loader shows the share of it
 * that has finished. Nothing here waits on a timer except a safety net for work that
 * never settles.
 */
type Task = { weight: number; done: boolean };

const tasks = new Map<string, Task>();
const subs = new Set<() => void>();
const emit = () => subs.forEach((fn) => fn());

export const loadTasks = {
  /** Registers work and marks it done when the promise settles (or after `timeoutMs`). */
  track(id: string, work: Promise<unknown>, weight = 1, timeoutMs = 8000) {
    if (tasks.has(id)) return;
    const task: Task = { weight, done: false };
    tasks.set(id, task);
    emit();
    const finish = () => {
      if (task.done) return;
      task.done = true;
      emit();
    };
    work.then(finish, finish);
    window.setTimeout(finish, timeoutMs);
  },
  /** Registers work finished later by calling the returned function. */
  start(id: string, weight = 1, timeoutMs = 8000) {
    let resolve: () => void = () => {};
    const work = new Promise<void>((r) => (resolve = r));
    this.track(id, work, weight, timeoutMs);
    return resolve;
  },
  /** 0..1 */
  progress() {
    let total = 0;
    let done = 0;
    tasks.forEach((t) => {
      total += t.weight;
      if (t.done) done += t.weight;
    });
    return total === 0 ? 0 : done / total;
  },
  settled() {
    return tasks.size > 0 && [...tasks.values()].every((t) => t.done);
  },
  subscribe(fn: () => void) {
    subs.add(fn);
    return () => {
      subs.delete(fn);
    };
  },
};
