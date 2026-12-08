export const HUB_PHOTO_BUCKET = "hub-photos";
export const HUB_PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const HUB_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export function validateHubPhoto(file: { type: string; size: number }) {
  if (!HUB_PHOTO_TYPES.some((type) => type === file.type)) return "Choose a JPG, PNG or WebP photo.";
  if (file.size === 0) return "This photo is empty. Choose another file.";
  if (file.size > HUB_PHOTO_MAX_BYTES) return "Choose a photo smaller than 5 MB.";
  return null;
}

export function hubPhotoPath(value: string) {
  const marker = `/storage/v1/object/authenticated/${HUB_PHOTO_BUCKET}/`;
  try {
    const url = new URL(value);
    const index = url.pathname.indexOf(marker);
    return index < 0 ? null : decodeURIComponent(url.pathname.slice(index + marker.length));
  } catch { return null; }
}