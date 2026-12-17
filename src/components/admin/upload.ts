"use client";

export type Uploaded = { id: string; url: string; name: string; mime: string; size: number; width: number | null; height: number | null };

/** Sends one file. `onProgress` receives the real share that has left the browser, 0–1. */
export function uploadFile(file: File, onProgress: (share: number) => void, replace?: string) {
  return new Promise<Uploaded>((resolve, reject) => {
    const request = new XMLHttpRequest();
    const query = new URLSearchParams({ name: file.name, ...(replace ? { replace } : {}) });
    request.open("POST", `/admin/media/upload?${query}`);
    request.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    request.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    request.onload = () => {
      let answer: { ok?: boolean; message?: string; media?: Uploaded } = {};
      try {
        answer = JSON.parse(request.responseText);
      } catch {}
      if (request.status === 200 && answer.media) resolve(answer.media);
      else reject(Error(answer.message ?? (request.status === 413 ? "The file is too large for this server." : "The upload failed. Try again.")));
    };
    request.onerror = () => reject(Error("The connection was lost during the upload. Try again."));
    request.send(file);
  });
}

export const ACCEPT = {
  image: "image/jpeg,image/png,image/webp,image/avif,image/gif,image/svg+xml",
  video: "video/mp4,video/webm",
  pdf: "application/pdf",
} as const;
export type MediaKind = keyof typeof ACCEPT;
export const kindOf = (mime: string): MediaKind => (mime.startsWith("video/") ? "video" : mime === "application/pdf" ? "pdf" : "image");

export const when = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
