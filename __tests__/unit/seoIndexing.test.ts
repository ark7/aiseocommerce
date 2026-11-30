/**
 * @jest-environment node
 */
process.env.JWT_SECRET = 'test-jwt-secret-for-seo-indexing';

import { NextRequest } from 'next/server';
import { middleware } from '@/middleware';
import { GET as getRobots } from '@/app/robots.txt/route';
import { headers } from 'next/headers';
import { getActiveStore } from '@/lib/store';
import {
  getStoreRobotsMetadata,
  INDEX_ROBOTS_METADATA,
  isDemoOrNoIndexStore,
  isNoIndexHost,
  isPrivateNonIndexablePath,
  NOINDEX_ROBOTS_METADATA,
  X_ROBOTS_NOINDEX_HEADER,
} from '@/lib/seoIndexing';

jest.mock('next/headers', () => ({
  headers: jest.fn(),
}));

jest.mock('@/lib/store', () => ({
  getActiveStore: jest.fn(),
}));

jest.mock('@/lib/prisma', () => ({ prisma: {} }));
jest.mock('@/lib/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));
jest.mock('@/lib/guestSession', () => ({
  generateGuestToken: jest.fn().mockResolvedValue('mock-guest-token'),
  verifyGuestToken: jest.fn().mockResolvedValue(null),
}));
jest.mock('jose', () => ({
  jwtVerify: jest.fn(),
}));

describe('SEO Indexing Policy, robots.txt, and X-Robots-Tag Middleware', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.SUPER_ADMIN_ALLOWED_HOSTS = 'panel.larisdari.web.id';
    delete process.env.NOINDEX_HOSTS;
  });

  it('identifies demo and platform internal hosts as noindex while allowing duplicated client domains', () => {
    expect(isNoIndexHost('demo.larisdari.web.id')).toBe(true);
    expect(isNoIndexHost('DEMO.LARISDARI.WEB.ID:443')).toBe(true);
    expect(isNoIndexHost('panel.larisdari.web.id')).toBe(true);
    expect(isNoIndexHost('billing.larisdari.web.id')).toBe(true);

    expect(isNoIndexHost('tokoklien.com')).toBe(false);
    expect(isNoIndexHost('shop.brandanda.id')).toBe(false);
    expect(isNoIndexHost('localhost')).toBe(false);

    expect(
      isDemoOrNoIndexStore({ id: 'demo-store-001', domain: 'demo.larisdari.web.id', isDemo: true })
    ).toBe(true);
    expect(
      isDemoOrNoIndexStore({ id: 'client-1', domain: 'tokoklien.com', isDemo: false }, 'tokoklien.com')
    ).toBe(false);
    expect(
      isDemoOrNoIndexStore({ id: 'client-1', domain: 'tokoklien.com', isDemo: false }, 'demo.larisdari.web.id')
    ).toBe(true);
  });

  it('computes robots metadata for demo vs client stores and sandbox products', () => {
    expect(
      getStoreRobotsMetadata({ id: 'demo-store-001', domain: 'demo.larisdari.web.id', isDemo: true })
    ).toEqual(NOINDEX_ROBOTS_METADATA);

    expect(
      getStoreRobotsMetadata(
        { id: 'client-1', domain: 'tokoklien.com', isDemo: false },
        { requestHost: 'tokoklien.com', forceNoIndex: true }
      )
    ).toEqual(NOINDEX_ROBOTS_METADATA);

    expect(
      getStoreRobotsMetadata(
        { id: 'client-1', domain: 'tokoklien.com', isDemo: false },
        { requestHost: 'tokoklien.com', forceNoIndex: false }
      )
    ).toEqual(INDEX_ROBOTS_METADATA);
  });

  it('identifies private transactional routes accurately', () => {
    expect(isPrivateNonIndexablePath('/admin')).toBe(true);
    expect(isPrivateNonIndexablePath('/admin/products')).toBe(true);
    expect(isPrivateNonIndexablePath('/billing/tok_123')).toBe(true);
    expect(isPrivateNonIndexablePath('/login')).toBe(true);
    expect(isPrivateNonIndexablePath('/cart')).toBe(true);

    expect(isPrivateNonIndexablePath('/')).toBe(false);
    expect(isPrivateNonIndexablePath('/products')).toBe(false);
    expect(isPrivateNonIndexablePath('/product/kaos-combed')).toBe(false);
    expect(isPrivateNonIndexablePath('/articles/panduan-seo')).toBe(false);
  });

  it('omits sitemap from robots.txt on demo.larisdari.web.id while keeping crawl open for noindex verification', async () => {
    (headers as jest.Mock).mockReturnValue(new Map([['host', 'demo.larisdari.web.id']]));
    (getActiveStore as jest.Mock).mockResolvedValue({
      id: 'demo-store-001',
      domain: 'demo.larisdari.web.id',
      isDemo: true,
    });

    const res = await getRobots(
      new Request('https://demo.larisdari.web.id/robots.txt', {
        headers: { host: 'demo.larisdari.web.id' },
      })
    );
    const body = await res.text();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/plain');
    expect(body).toContain('Allow: /');
    expect(body).not.toContain('Sitemap:');
  });

  it('includes tenant sitemap URL in robots.txt for duplicated end-user client websites', async () => {
    (headers as jest.Mock).mockReturnValue(new Map([['host', 'tokoklien.com']]));
    (getActiveStore as jest.Mock).mockResolvedValue({
      id: 'client-1',
      domain: 'tokoklien.com',
      isDemo: false,
    });

    const res = await getRobots(
      new Request('https://tokoklien.com/robots.txt', {
        headers: { host: 'tokoklien.com' },
      })
    );
    const body = await res.text();
    expect(res.status).toBe(200);
    expect(body).toContain('Allow: /');
    expect(body).toContain('Sitemap: https://tokoklien.com/sitemap.xml');
  });

  it('sets X-Robots-Tag noindex header on demo & panel hosts and private client paths, but never on public client pages', async () => {
    const demoReq = new NextRequest('https://demo.larisdari.web.id/products', {
      headers: { host: 'demo.larisdari.web.id' },
    });
    const demoRes = await middleware(demoReq);
    expect(demoRes.headers.get('X-Robots-Tag')).toBe(X_ROBOTS_NOINDEX_HEADER);

    const demoRobotsReq = new NextRequest('https://demo.larisdari.web.id/robots.txt', {
      headers: { host: 'demo.larisdari.web.id' },
    });
    const demoRobotsRes = await middleware(demoRobotsReq);
    expect(demoRobotsRes.headers.get('X-Robots-Tag')).toBeNull();

    const panelReq = new NextRequest('https://panel.larisdari.web.id/super-admin', {
      headers: { host: 'panel.larisdari.web.id' },
    });
    const panelRes = await middleware(panelReq);
    expect(panelRes.headers.get('X-Robots-Tag')).toBe(X_ROBOTS_NOINDEX_HEADER);

    const clientPublicReq = new NextRequest('https://tokoklien.com/products', {
      headers: { host: 'tokoklien.com' },
    });
    const clientPublicRes = await middleware(clientPublicReq);
    expect(clientPublicRes.headers.get('X-Robots-Tag')).toBeNull();

    const clientLoginReq = new NextRequest('https://tokoklien.com/login', {
      headers: { host: 'tokoklien.com' },
    });
    const clientLoginRes = await middleware(clientLoginReq);
    expect(clientLoginRes.headers.get('X-Robots-Tag')).toBe(X_ROBOTS_NOINDEX_HEADER);
  });
});
