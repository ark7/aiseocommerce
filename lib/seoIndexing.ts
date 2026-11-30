export const DEMO_STORE_ID = 'demo-store-001';

export const DEFAULT_NOINDEX_HOSTS = [
  'demo.larisdari.web.id',
  'demo-store.local',
  'panel.larisdari.web.id',
  'billing.larisdari.web.id',
] as const;

export const X_ROBOTS_NOINDEX_HEADER = 'noindex, nofollow, noarchive, noimageindex';

export const NOINDEX_ROBOTS_METADATA = {
  index: false,
  follow: false,
  nocache: true,
  googleBot: {
    index: false,
    follow: false,
    noimageindex: true,
  },
} as const;

export const INDEX_ROBOTS_METADATA = {
  index: true,
  follow: true,
} as const;

export interface StoreSeoLike {
  id?: string | null;
  domain?: string | null;
  isDemo?: boolean | null;
}

const PRIVATE_NON_INDEXABLE_PREFIXES = [
  '/admin',
  '/super-admin',
  '/billing',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/cart',
  '/orders',
  '/unauthorized',
  '/api',
] as const;

/**
 * Normalizes a Host / x-forwarded-host / URL string into a lowercase bare hostname.
 */
export function normalizeHost(host?: string | null): string {
  if (!host) return '';
  let raw = host.split(',')[0].trim().toLowerCase();
  if (!raw) return '';

  raw = raw.replace(/^https?:\/\//, '').split('/')[0];
  raw = raw
    .replace(/^\[([^\]]+)\](?::\d+)?$/, '$1')
    .split(':')[0]
    .trim();

  return raw;
}

function isLocalLoopbackHost(normalizedHost: string): boolean {
  return (
    normalizedHost === 'localhost' ||
    normalizedHost === '127.0.0.1' ||
    normalizedHost === '::1' ||
    normalizedHost.endsWith('.localhost') ||
    normalizedHost.endsWith('.local')
  );
}

/**
 * Returns all hostnames that must be excluded from search engine indexing
 * (demo storefront, internal control plane / billing hosts, and optional env overrides).
 */
export function getNoIndexHosts(): string[] {
  const hosts = new Set<string>(DEFAULT_NOINDEX_HOSTS);

  const extraHosts = process.env.NOINDEX_HOSTS;
  if (extraHosts) {
    for (const entry of extraHosts.split(',')) {
      const normalized = normalizeHost(entry);
      if (normalized && normalized !== 'localhost' && normalized !== '127.0.0.1' && normalized !== '::1') {
        hosts.add(normalized);
      }
    }
  }

  const superAdminHosts = process.env.SUPER_ADMIN_ALLOWED_HOSTS;
  if (superAdminHosts) {
    for (const entry of superAdminHosts.split(',')) {
      const normalized = normalizeHost(entry);
      if (normalized && !isLocalLoopbackHost(normalized)) {
        hosts.add(normalized);
      }
    }
  }

  return Array.from(hosts);
}

/**
 * Checks whether a hostname belongs to demo or internal non-indexable hosts.
 */
export function isNoIndexHost(host?: string | null): boolean {
  const normalized = normalizeHost(host);
  if (!normalized || normalized === 'localhost' || normalized === '127.0.0.1' || normalized === '::1') {
    return false;
  }

  return getNoIndexHosts().includes(normalized);
}

/**
 * Checks whether the store/request context represents a demo or internal platform host
 * (true => must be noindex; false => indexable duplicated end-user store).
 */
export function isDemoOrNoIndexStore(
  store?: StoreSeoLike | null,
  requestHost?: string | null
): boolean {
  if (isNoIndexHost(requestHost)) {
    return true;
  }

  if (!store) {
    return false;
  }

  if (store.isDemo === true || store.id === DEMO_STORE_ID) {
    return true;
  }

  if (isNoIndexHost(store.domain)) {
    return true;
  }

  return false;
}

/**
 * Checks whether a path is private/transactional and should never be indexed
 * even on duplicated end-user production stores.
 */
export function isPrivateNonIndexablePath(pathname: string): boolean {
  const cleanPath = (pathname || '/').split('?')[0].toLowerCase();
  return PRIVATE_NON_INDEXABLE_PREFIXES.some(
    (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`)
  );
}

/**
 * Resolves Next.js Metadata `robots` object consistently for a store page.
 */
export function getStoreRobotsMetadata(
  store?: StoreSeoLike | null,
  options?: { requestHost?: string | null; forceNoIndex?: boolean }
) {
  if (options?.forceNoIndex || isDemoOrNoIndexStore(store, options?.requestHost)) {
    return NOINDEX_ROBOTS_METADATA;
  }

  return INDEX_ROBOTS_METADATA;
}
