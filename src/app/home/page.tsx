import type { Metadata } from "next";
import { Fragment, ViewTransition, type ReactNode } from "react";
import { About } from "@/components/sections/About";
import { Career } from "@/components/sections/Career";
import { Contact } from "@/components/sections/Contact";
import { FeaturedWork } from "@/components/sections/FeaturedWork";
import { PortfolioHero } from "@/components/sections/PortfolioHero";
import { Services } from "@/components/sections/Services";
import { Skills } from "@/components/sections/Skills";
import { VideoShowcase } from "@/components/sections/VideoShowcase";
import type { SectionKey } from "@/lib/content-fields";
import { getContent } from "@/lib/published";
import { sections } from "@/lib/sections";

export const metadata: Metadata = { alternates: { canonical: "/home" } };

const parts: Record<SectionKey, ReactNode> = {
  hero: <PortfolioHero />,
  work: <FeaturedWork />,
  services: <Services />,
  videos: <VideoShowcase />,
  career: <Career />,
  skills: <Skills />,
  about: <About />,
  contact: <Contact />,
};

export default async function Home() {
  const { order } = sections(await getContent());
  return (
    <ViewTransition enter={{ page: "page", play: "play-enter", default: "none" }} exit={{ page: "page", default: "none" }} default="none">
      <main id="main" tabIndex={-1} data-portfolio-home className={order[0] === "hero" ? undefined : "pt-[var(--nav-h)]"}>
        {order.map((key) => (
          <Fragment key={key}>{parts[key]}</Fragment>
        ))}
      </main>
    </ViewTransition>
  );
}
