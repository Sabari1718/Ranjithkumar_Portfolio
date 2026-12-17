import { image } from "@/lib/images";

/**
 * AquaPure brand identity case study. All copy is verbatim from Portfolio.pdf
 * pages 7, 8 and 10 (only obvious typos are corrected); all images are the original
 * artwork extracted from the same pages.
 */
export const aquapure = {
  brand: "AquaPure",
  industry: "Beverage",
  tagline: "Pure Water, Pure Life",
  intro:
    "AquaPure is a premium bottled water brand dedicated to delivering clean, safe, and refreshing drinking water for everyday life. The brand is built on the core values of purity, trust, and sustainability, ensuring every product meets the highest standards of quality and reliability. AquaPure believes that access to pure water is essential for a healthy lifestyle, and its mission is to provide hydration that people can depend on with confidence.",

  features: [
    { label: "Target Audience", value: "Families, Professionals & Health Conscious Consumers" },
    { label: "Logo Style", value: "Minimal Combination Mark" },
    { label: "Brand Personality", value: "Clean, Fresh & Trustworthy" },
    { label: "Core Values", value: "Purity, Quality & Sustainability" },
    { label: "Packaging", value: "Eco-Friendly & Recyclable Bottles" },
    { label: "Brand Promise", value: "Safe, Pure & Refreshing Hydration" },
  ],

  /** Logo construction annotations (page 8). */
  construction: [
    {
      id: "wordmark",
      title: "Wordmark Logo",
      kicker: "Main Logo",
      text: "A minimal combination mark: the water-drop symbol above the AquaPure wordmark and its tagline.",
    },
    {
      id: "negative-space",
      title: "Negative Space",
      kicker: "The mark",
      text: "The letter “A” is created using negative space to represent clarity and smart design.",
    },
    {
      id: "water-drop",
      title: "Water Drop Shape",
      kicker: "The symbol",
      text: "The water drop represents purity, freshness, and the essence of water, the core of our brand.",
    },
    {
      id: "tagline",
      title: "Tagline",
      kicker: "Pure Water, Pure Life",
      text: "Simple, clear, and strong. Communicates the brand promise in a memorable way.",
    },
  ],

  typeface: {
    name: "Cinzel Bold",
    qualities: ["Clean", "Readable", "Modern & Elegant"],
    text: "A Cinzel bold typeface used to communicate trust, purity, and premium quality.",
    alphabet: "Aa Bb Cc Dd Ee Ff Gg Hh Ii Jj Kk Ll Mm Nn Oo Pp Qq Rr Ss Tt Uu Vv Ww Xx Yy Zz",
  },

  palette: [
    { hex: "#0F5DAA", ink: "#FFFFFF" },
    { hex: "#4DA8FF", ink: "#080808" },
    { hex: "#FFFFFF", ink: "#080808" },
    { hex: "#EAF2F8", ink: "#080808" },
  ],
  colorMeaning: {
    title: "Blue color",
    values: ["Trust & Reliability", "Purity & Cleanliness", "Calmness & Balance", "Health & Freshness", "Premium & Professional"],
  },

  images: {
    logo: image("/images/aquapure/logo.webp"),
    waterDrop: image("/images/aquapure/water-drop.webp"),
    bottle: image("/images/aquapure/bottle.webp"),
    businessCards: image("/images/aquapure/business-cards.webp"),
    store: image("/images/aquapure/store.webp"),
    van: image("/images/aquapure/van.webp"),
    stationery: image("/images/aquapure/stationery.webp"),
    appIcon: image("/images/aquapure/app-icon.webp"),
    instagram: image("/images/aquapure/instagram.webp"),
    websiteLaptop: image("/images/aquapure/website-laptop.webp"),
    websiteBrowser: image("/images/aquapure/website-browser.webp"),
  },

  applications: {
    title: "Full",
    accent: "Branding",
    text: "Stationery, print, retail, fleet and digital touchpoints — the identity applied across the brand.",
  },

  /** Logo on each brand background (page 7). */
  variants: [
    { label: "On deep navy", image: image("/images/aquapure/logo-on-navy.webp") },
    { label: "On mist", image: image("/images/aquapure/logo-on-mist.webp") },
    { label: "Mono on white", image: image("/images/aquapure/logo-on-white.webp") },
    { label: "Reversed on black", image: image("/images/aquapure/logo-on-black.webp") },
  ],
} as const;
