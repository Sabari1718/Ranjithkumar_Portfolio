/** What a saved video address is: a file to play, a YouTube or Vimeo player, or a page to open. */
export type VideoSource = { kind: "file"; src: string } | { kind: "embed"; src: string; poster?: string } | { kind: "link"; src: string };

export function videoSource(url: string): VideoSource {
  if (url.startsWith("/") || /\.(mp4|webm|m4v)(\?|$)/i.test(url)) return { kind: "file", src: url };
  const youtube = url.match(/^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/i)?.[1];
  if (youtube) return { kind: "embed", src: `https://www.youtube-nocookie.com/embed/${youtube}?autoplay=1&rel=0`, poster: `https://i.ytimg.com/vi/${youtube}/hqdefault.jpg` };
  const vimeo = url.match(/^https:\/\/(?:www\.|player\.)?vimeo\.com\/(?:video\/)?(\d+)/i)?.[1];
  if (vimeo) return { kind: "embed", src: `https://player.vimeo.com/video/${vimeo}?autoplay=1` };
  return { kind: "link", src: url };
}
