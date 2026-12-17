/**
 * Work history, education, skills and tools, exactly as in the resume that visitors can
 * download (public/Ranjith_Kumar_Resume.pdf). Update both together.
 */
export interface Job {
  company: string;
  role: string;
  start: string;
  /** "Present" marks the current company. */
  end: string;
  duties: readonly string[];
}

/** Latest first. */
export const jobs: readonly Job[] = [
  {
    company: "Skite Digital",
    role: "Video Editor & Graphic Designer",
    start: "April 2026",
    end: "Present",
    duties: [
      "Design social media creatives and promotional graphics aligned with brand requirements.",
      "Edit promotional videos, reels, and client content with creative transitions, motion graphics, and captions.",
      "Deliver high-quality visual content within deadlines and incorporate client feedback.",
    ],
  },
  {
    company: "Moonmoos Studios",
    role: "Graphic Designer & Wedding Album Designer",
    start: "September 2024",
    end: "February 2026",
    duties: [
      "Designed professional wedding albums with creative layouts and visual storytelling.",
      "Created graphic designs using typography, color theory, and composition.",
      "Developed customized album concepts and print-ready designs.",
    ],
  },
  {
    company: "Fortune Innovatives",
    role: "Graphic Designer",
    start: "April 2024",
    end: "August 2024",
    duties: [
      "Created promotional graphics and visual designs for digital and print media.",
      "Developed creative layouts with attention to typography, color harmony, and composition.",
    ],
  },
];

export const education = {
  degree: "B.Sc. Computer Science",
  college: "SNMV College",
  years: "2020 – 2023",
  /** Out of 10. */
  cgpa: 8,
};

export const skills = [
  {
    title: "Graphic Design",
    items: ["Logo Design", "Brand Identity", "Social Media Creatives", "Packaging Design", "Print Media", "Wedding Album Design"],
  },
  {
    title: "Video Editing",
    items: ["Promotional Videos", "Reels Editing", "Motion Graphics", "Transitions", "Captions", "Visual Storytelling"],
  },
] as const;

/** `mark`: a short text mark (no brand logos are used on the site). */
export const tools = [
  { name: "Adobe Photoshop", mark: "Ps" },
  { name: "Adobe Illustrator", mark: "Ai" },
  { name: "Adobe Premiere Pro", mark: "Pr" },
  { name: "Adobe After Effects", mark: "Ae" },
] as const;

export const resume = { href: "/Ranjith_Kumar_Resume.pdf", fileName: "Ranjith_Kumar_Resume.pdf" };
