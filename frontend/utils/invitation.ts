export function getWeddingPath(token?: string | null): string {
  const invitationToken = token?.trim();
  return invitationToken ? `/?token=${encodeURIComponent(invitationToken)}` : "/";
}

export function getInvitationPath(token: string): string {
  return `/invite/${encodeURIComponent(token.trim())}`;
}

export function getInvitationUrl(token: string): string {
  const baseUrl =
    // Browser-generated links belong to the frontend, even if an old
    // environment setting still points at the backend deployment.
    (typeof window !== "undefined" && window.location.origin) ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000";

  const cleanBase = baseUrl.replace(/\/+$/, "");
  return `${cleanBase}${getWeddingPath(token)}`;
}

const WEDDING_SECTIONS = new Set(["home", "couple", "details", "venue", "schedule", "rsvp"]);

export function getSectionIdFromPathname(pathname: string): string | null {
  const normalized = pathname.replace(/^\/+|\/+$/g, "");
  return WEDDING_SECTIONS.has(normalized) ? normalized : null;
}

export function updateSectionUrl(sectionId: string, mode: "push" | "replace" = "push"): void {
  if (typeof window === "undefined") return;
  const targetUrl = `/${sectionId}${window.location.search}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (currentUrl === targetUrl) return;

  if (mode === "push") {
    window.history.pushState(window.history.state, "", targetUrl);
  } else {
    window.history.replaceState(window.history.state, "", targetUrl);
  }
}

export function scrollToSection(
  sectionId: string,
  options?: { instant?: boolean; historyMode?: "push" | "replace" | "none" }
): boolean {
  if (typeof window === "undefined") return false;
  const section = document.getElementById(sectionId);
  if (!section) return false;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior: ScrollBehavior = options?.instant || prefersReducedMotion ? "auto" : "smooth";

  if (sectionId === "home") {
    window.scrollTo({ top: 0, behavior });
  } else {
    section.scrollIntoView({ behavior, block: "start" });
  }

  const historyMode = options?.historyMode ?? "push";
  if (historyMode !== "none") {
    updateSectionUrl(sectionId, historyMode);
  }
  return true;
}
