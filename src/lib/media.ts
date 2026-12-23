/** Public media (audio, pictures) lives in R2 and is served by app/media/[...path]. */
export const MEDIA_BASE = "/media/";
export const mediaUrl = (path: string) => MEDIA_BASE + path;
