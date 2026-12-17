import { Fragment } from "react";
import type { SectionKey } from "@/lib/content-fields";
import { getContent } from "@/lib/published";
import { sections } from "@/lib/sections";
import { About } from "./About";
import { Career } from "./Career";
import { Contact } from "./Contact";
import { Skills } from "./Skills";

const parts: Partial<Record<SectionKey, React.ReactNode>> = { career: <Career />, skills: <Skills />, about: <About />, contact: <Contact /> };

/** The sections under the projects on the Work and project pages, in the order of the homepage. */
export async function PortfolioDetails() {
  const { order } = sections(await getContent());
  return order.map((key) => <Fragment key={key}>{parts[key]}</Fragment>);
}
