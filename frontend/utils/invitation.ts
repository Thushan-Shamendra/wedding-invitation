export function getWeddingPath(token?: string | null): string {
  const invitationToken = token?.trim();
  return invitationToken ? `/?token=${encodeURIComponent(invitationToken)}` : "/";
}

export function getInvitationPath(token: string): string {
  return `/invite/${encodeURIComponent(token.trim())}`;
}

export function getInvitationUrl(token: string): string {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    (typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "http://localhost:3000");

  const cleanBase = baseUrl.replace(/\/+$/, "");
  return `${cleanBase}${getWeddingPath(token)}`;
}
