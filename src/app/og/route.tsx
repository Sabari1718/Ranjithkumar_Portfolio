import { ImageResponse } from "next/og";
import { site } from "@/data/site";
import { published } from "@/lib/published";

/** The sharing card, used until another image is chosen in the website settings. */
export async function GET() {
  const content = await published();
  const handle = (left: string, top: string) => (
    <div style={{ position: "absolute", left, top, width: 14, height: 14, marginLeft: -7, marginTop: -7, background: site.colors.accent }} />
  );
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: site.colors.paper,
          color: site.colors.ink,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ position: "relative", display: "flex", flexDirection: "column", padding: "48px 64px", border: `2px dashed ${site.colors.accent}` }}>
          {handle("0%", "0%")}
          {handle("100%", "0%")}
          {handle("0%", "100%")}
          {handle("100%", "100%")}
          <div style={{ fontSize: 26, letterSpacing: 6, color: "#9a9a96" }}>GRAPHIC DESIGN PORTFOLIO</div>
          <div style={{ display: "flex", fontSize: 128, fontWeight: 900, letterSpacing: -6, lineHeight: 1, marginTop: 18 }}>
            {(content.settings?.[0]?.siteName ?? site.name).toUpperCase()}
            <span style={{ color: site.colors.accent }}>.</span>
          </div>
          <div style={{ fontSize: 32, marginTop: 22 }}>{content.hero?.[0]?.role ?? site.role}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
