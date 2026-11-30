const DEFAULT_DESTINATION = "/tien-do-hoc-tap";

export function authDestination(value: string | null) {
  if (!value?.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return DEFAULT_DESTINATION;
  }

  const url = new URL(value, "https://app.invalid");
  if (url.origin !== "https://app.invalid" || url.pathname.startsWith("//")) {
    return DEFAULT_DESTINATION;
  }

  return url.pathname + url.search + url.hash;
}
