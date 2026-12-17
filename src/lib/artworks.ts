import type { PublicContent } from "./content-fields";
import { picture } from "./pictures";

/** The artwork pieces of a project, in order. */
export function artwork(content: PublicContent, project: string) {
  return (content.artwork ?? []).flatMap((row, i) => {
    const image = row.project === project && picture(content, row.image);
    return image ? [{ slug: `${project}-${i}`, title: row.title, name: row.title, brand: row.title, product: row.product ?? "", category: row.category ?? "", image }] : [];
  });
}
