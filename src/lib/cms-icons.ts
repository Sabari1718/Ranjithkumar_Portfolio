import {
  Aperture, Award, BadgeCheck, BookOpen, Box, Brush, Camera, Captions, Clapperboard, Crop, Droplet, Film, Gem, Globe, Image as ImageIcon,
  Layers, Layout, Lightbulb, Megaphone, Monitor, Music, Package, Palette, PenTool, Play, Printer, Scissors, Shapes, Smartphone, Sparkles,
  Star, Type, Video, Wand, type LucideIcon,
} from "lucide-react";

/** Icons that skills, tools and services can use. The key is what the database stores. */
export const cmsIcons: Record<string, LucideIcon> = {
  aperture: Aperture, award: Award, badge: BadgeCheck, book: BookOpen, box: Box, brush: Brush, camera: Camera, captions: Captions,
  clapperboard: Clapperboard, crop: Crop, droplet: Droplet, film: Film, gem: Gem, globe: Globe, image: ImageIcon, layers: Layers, layout: Layout,
  lightbulb: Lightbulb, megaphone: Megaphone, monitor: Monitor, music: Music, package: Package, palette: Palette, pen: PenTool, play: Play,
  printer: Printer, scissors: Scissors, shapes: Shapes, smartphone: Smartphone, sparkles: Sparkles, star: Star, type: Type, video: Video, wand: Wand,
};
