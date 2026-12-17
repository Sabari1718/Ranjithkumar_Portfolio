import { linkList, lines, orderedSections, type PublicContent } from "./content-fields";
import { projectList } from "./project-list";

/** Which homepage sections show, and in which order. Sections without content are left out. */
export function sections(content: PublicContent) {
  const settings = content.settings?.[0];
  const hidden = new Set(lines(settings?.hiddenSections));
  const filled: Record<string, boolean> = {
    hero: true,
    work: projectList(content, true).length > 0,
    services: Boolean(content.services?.length),
    videos: Boolean(content.videos?.length),
    experience: Boolean(content.experience?.length),
    education: Boolean(content.education?.length),
    skills: Boolean(content.skills?.length || content.tools?.length),
    about: Boolean(content.about?.length),
    contact: Boolean(content.contact?.length),
  };
  const shows = (key: string): boolean => (key === "career" ? shows("experience") || shows("education") : filled[key] && !hidden.has(key));
  return { order: orderedSections(settings?.sectionOrder).filter(shows), shows };
}

/** The public menu, without links to sections that are not there. */
export function navigation(content: PublicContent) {
  const { shows } = sections(content);
  const anchors = ["work", "services", "videos", "experience", "education", "skills", "about", "contact"];
  return linkList(content.settings?.[0]?.navigation).filter(({ href }) => {
    const anchor = href.match(/^\/home#([\w-]+)$/)?.[1];
    return !anchor || !anchors.includes(anchor) || shows(anchor);
  });
}
