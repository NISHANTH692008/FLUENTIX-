const CONTROL_CHARS_REGEX = /[\u0000-\u001f\u007f]/;
const MAX_SAFE_URL_LENGTH = 500;

/**
 * Validates user-supplied avatar/profile image URLs so only well-formed
 * HTTPS URLs (never javascript:, data:, http:, or control characters)
 * are stored or rendered in the DOM.
 */
export function sanitizeSafeHttpsUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') {
    return undefined;
  }

  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_SAFE_URL_LENGTH || CONTROL_CHARS_REGEX.test(trimmed)) {
    return undefined;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || !parsed.hostname) {
      return undefined;
    }
    const normalized = parsed.href;
    if (normalized.length > MAX_SAFE_URL_LENGTH) {
      return undefined;
    }
    return normalized;
  } catch {
    return undefined;
  }
}
