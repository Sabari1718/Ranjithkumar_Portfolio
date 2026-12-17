import type { Metadata, Viewport } from "next";
import { Inter, Mrs_Saint_Delafield, Poppins } from "next/font/google";
import { Suspense } from "react";
import { ContentProvider } from "@/components/ContentProvider";
import { Cursor } from "@/components/layout/Cursor";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Loader } from "@/components/layout/Loader";
import { PreviewBar } from "@/components/layout/PreviewBar";
import { ProjectTransition } from "@/components/layout/ProjectTransition";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { isProfile, linksFor } from "@/data/contact";
import { site } from "@/data/site";
import { lines, ORIGINAL_PORTRAIT, type PublicContent } from "@/lib/content-fields";
import { getContent, isPreview } from "@/lib/published";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const script = Mrs_Saint_Delafield({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-script-face",
  display: "swap",
  preload: false, // only the About heading uses it
});

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  const settings = content.settings?.[0] ?? {};
  const { siteName, title, description } = settings;
  return {
    metadataBase: new URL(site.seo.url),
    title: { default: title, template: `%s — ${siteName}` },
    description,
    applicationName: `${siteName} Portfolio`,
    authors: [{ name: siteName }],
    creator: siteName,
    keywords: [...new Set([siteName, content.hero?.[0]?.role, ...(content.services ?? []).map((s) => s.title), ...(content.projects ?? []).map((p) => p.category)])].filter((word): word is string => Boolean(word)),
    alternates: { canonical: "/" },
    icons: { icon: settings.favicon || "/icon.svg" },
    openGraph: {
      type: "website",
      title,
      description,
      siteName: `${siteName} Portfolio`,
      locale: "en",
      images: [settings.ogImage ? { url: settings.ogImage, alt: title } : { url: "/og", width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: site.colors.paper,
};

/**
 * Runs before first paint: marks JS as available (text reveals start hidden) and skips
 * the loader when the intro has already played in this browser session.
 */
const bootScript = `(function(){var d=document.documentElement;d.classList.add('js');try{if(sessionStorage.getItem('rk:intro'))d.setAttribute('data-intro','seen')}catch(e){}})();`;

function personData(content: PublicContent) {
  const about = content.about?.[0];
  const portrait = content.photo?.find((p) => p.key === "about")?.url || ORIGINAL_PORTRAIT;
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: about?.name,
    jobTitle: about?.role,
    description: lines(about?.paragraphs)[0],
    url: site.seo.url,
    image: new URL(portrait, site.seo.url).toString(),
    knowsAbout: content.services?.map((s) => s.title),
    sameAs: linksFor(content.contact?.[0]).filter(isProfile).map((l) => l.href),
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const content = await getContent();
  return (
    <html lang="en" className={`${poppins.variable} ${inter.variable} ${script.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body>
        <ContentProvider value={content}>
          <Suspense>
            <SiteChrome>
              <a href="#main" className="skip-link">
                Skip to content
              </a>
              <SmoothScroll />
              <Header />
            </SiteChrome>
          </Suspense>
          {children}
          <Suspense>
            <SiteChrome>
              <Footer />
              <ProjectTransition />
              <Loader />
              <Cursor />
              <div className="grain" aria-hidden="true" />
            </SiteChrome>
          </Suspense>
          {(await isPreview()) && <PreviewBar />}
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personData(content)).replace(/</g, "\\u003c") }} />
        </ContentProvider>
      </body>
    </html>
  );
}
