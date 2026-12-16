const DEFAULT_ADMIN_EMAILS = ["talljack81@gmail.com", "yugang.cao12@gmail.com"];

export function getAdminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS;
  if (!raw || !raw.trim()) return DEFAULT_ADMIN_EMAILS;
  return raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function getNotifyEmails(): string[] {
  const raw = process.env.NOTIFY_EMAILS;
  if (raw && raw.trim()) {
    return raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  }
  const primary = getAdminEmails()[0] || "talljack81@gmail.com";
  return [primary];
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return getAdminEmails().includes(email.trim().toLowerCase());
}
