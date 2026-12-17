"use client";

import { useEffect } from "react";

/** Whether a form on this page has changes that are not saved. Read by the menu before it navigates. */
let unsaved = false;
export const hasUnsaved = () => unsaved;

export function useUnsaved(dirty: boolean) {
  useEffect(() => {
    unsaved = dirty;
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => {
      unsaved = false;
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty]);
}

export const leaveQuestion = {
  title: "Leave without saving?",
  text: "Your latest changes on this page are not saved yet. They will be lost.",
  confirm: "Leave without saving",
  cancel: "Keep editing",
  danger: true,
};
