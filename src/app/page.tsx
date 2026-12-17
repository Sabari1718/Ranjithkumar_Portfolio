import { ViewTransition } from "react";
import { Hero } from "@/components/sections/Hero";

export default function Entry() {
  return (
    <ViewTransition enter={{ page: "page", default: "none" }} exit={{ page: "page", play: "play-exit", default: "none" }} default="none">
      <main id="main" tabIndex={-1} className="fixed inset-0 overflow-clip overscroll-none">
        <Hero />
      </main>
    </ViewTransition>
  );
}
