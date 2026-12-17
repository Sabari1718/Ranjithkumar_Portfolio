"use client";

import { useSyncExternalStore } from "react";
import { when } from "./upload";

const still = () => () => {};

/** A date and time in the visitor's own time zone, which the server cannot know. */
export function When({ iso }: { iso: string }) {
  const text = useSyncExternalStore(still, () => when(iso), () => "");
  return <time dateTime={iso}>{text}</time>;
}
