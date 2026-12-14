export function webApiBase(...values) {
  for (const value of values) {
    const url = value?.trim().replace(/\/+$/, '');
    if (!url || url.includes('\\')) continue;
    if (url.startsWith('/') && !url.startsWith('//')) return url;
    if (/^https?:\/\//i.test(url)) {
      try {
        const parsed = new URL(url);
        if (parsed.hostname && !parsed.username && !parsed.password && !parsed.search && !parsed.hash) return url;
      } catch {
        // Continue with the next configured address.
      }
    }
  }
  return '/api';
}
