import { aquapure } from "@/data/aquapure";
import type { PublicContent } from "./content-fields";
import { picture } from "./pictures";

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const isImage = (v: unknown): v is { src: string; width: number; height: number } => isObject(v) && typeof v.src === "string" && typeof v.width === "number";

/** The original AquaPure case study as flat values: "palette.0.hex" → "#0F5DAA". */
export const caseValues: Record<string, string> = {};
(function collect(path: string, value: unknown) {
  if (isImage(value)) caseValues[path] = value.src;
  else if (typeof value === "string") caseValues[path] = value;
  else if (value && typeof value === "object") for (const [key, v] of Object.entries(value)) collect(path ? `${path}.${key}` : key, v);
})("", aquapure);

type Case = typeof aquapure;

/** The case study as edited in the admin. Cleared texts and pictures are left out. */
export function brandCase(content: PublicContent): Case {
  const row = content.brandCase?.[0] ?? {};
  const build = (path: string, value: unknown): unknown => {
    if (isImage(value)) return picture(content, row[path] ?? value.src);
    if (typeof value === "string") return row[path] ?? value;
    if (Array.isArray(value)) return value.map((v, i) => build(`${path}.${i}`, v)).filter((v) => (isObject(v) ? Object.entries(v).some(([k, x]) => k !== "id" && x) : v));
    if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, build(path ? `${path}.${key}` : key, v)]));
    return value;
  };
  return build("", aquapure) as Case;
}
