import { isSafeTarget } from "./ssrf-guard";

// Safe fetch that does not follow redirects automatically.
// If a redirect is returned, validates the target before following.
export async function safeFetch(
  url: string,
  init?: RequestInit
): Promise<Response> {
  const response = await fetch(url, { ...init, redirect: "manual" });

  // Handle redirects manually
  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("location");
    if (location) {
      const redirectUrl = new URL(location, url).toString();
      if (!isSafeTarget(redirectUrl)) {
        throw new Error("unsafe_redirect_target");
      }
      return safeFetch(redirectUrl, init);
    }
  }

  return response;
}
