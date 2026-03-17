export function extractDomain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function extractOrigin(url: string): string {
  try {
    const u = new URL(url);
    return u.origin;
  } catch {
    return url;
  }
}

/** Check if a URL matches any excluded domain pattern. Supports wildcards like *.example.com */
export function isExcluded(url: string, patterns: string[]): boolean {
  let hostname: string;
  try {
    hostname = new URL(url).hostname;
  } catch {
    return false;
  }

  for (const pattern of patterns) {
    if (matchesDomainPattern(hostname, pattern)) return true;
  }
  return false;
}

function matchesDomainPattern(hostname: string, pattern: string): boolean {
  if (pattern.startsWith('*.')) {
    const suffix = pattern.slice(2);
    return hostname === suffix || hostname.endsWith('.' + suffix);
  }
  return hostname === pattern || hostname.endsWith('.' + pattern);
}

/** Returns true for URLs the extension should never archive (chrome://, about:, etc.) */
export function isArchivableUrl(url: string): boolean {
  if (!url) return false;
  try {
    const u = new URL(url);
    const BLOCKED_SCHEMES = ['chrome:', 'chrome-extension:', 'about:', 'data:', 'javascript:', 'file:'];
    return !BLOCKED_SCHEMES.includes(u.protocol);
  } catch {
    return false;
  }
}
