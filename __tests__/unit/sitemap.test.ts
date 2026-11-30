import sitemap from '@/app/sitemap';
import { prisma } from '@/lib/prisma';
import { getActiveStore } from '@/lib/store';
import { headers } from 'next/headers';

jest.mock('next/headers', () => ({
  headers: jest.fn(),
}));

jest.mock('@/lib/store', () => ({
  getActiveStore: jest.fn(),
}));

jest.mock('@/lib/prisma', () => ({
  prisma: {
    product: { findMany: jest.fn() },
    category: { findMany: jest.fn() },
    article: { findMany: jest.fn() },
    landingPage: { findMany: jest.fn() },
  },
}));

const CLIENT_STORE = { id: 'store-client-1', domain: 'tokosaya.example', isDemo: false };
const DEMO_STORE = { id: 'demo-store-001', domain: 'demo.larisdari.web.id', isDemo: true };

describe('app/sitemap.ts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (headers as jest.Mock).mockReturnValue(new Map([['host', 'tokosaya.example']]));
    (getActiveStore as jest.Mock).mockResolvedValue(CLIENT_STORE);
    (prisma.product.findMany as jest.Mock).mockResolvedValue([
      { slug: 'kopi-arabika', updatedAt: new Date('2026-01-02T03:04:05.000Z') },
    ]);
    (prisma.category.findMany as jest.Mock).mockResolvedValue([
      { slug: 'minuman', updatedAt: new Date('2026-01-01T00:00:00.000Z') },
    ]);
    (prisma.article.findMany as jest.Mock).mockResolvedValue([
      { slug: 'manfaat-kopi', updatedAt: new Date('2026-01-03T00:00:00.000Z') },
    ]);
    (prisma.landingPage.findMany as jest.Mock).mockResolvedValue([
      { slug: 'promo-ramadhan', updatedAt: new Date('2026-01-04T00:00:00.000Z') },
    ]);
  });

  it('returns empty array when no store is found', async () => {
    (getActiveStore as jest.Mock).mockResolvedValue(null);

    const result = await sitemap();
    expect(result).toEqual([]);
    expect(prisma.product.findMany).not.toHaveBeenCalled();
    expect(prisma.landingPage.findMany).not.toHaveBeenCalled();
  });

  it('returns empty array for demo store and demo/internal hosts so demo products stay out of Search Console', async () => {
    (headers as jest.Mock).mockReturnValue(new Map([['host', 'demo.larisdari.web.id']]));
    (getActiveStore as jest.Mock).mockResolvedValue(DEMO_STORE);

    const demoResult = await sitemap();
    expect(demoResult).toEqual([]);
    expect(prisma.product.findMany).not.toHaveBeenCalled();

    // Even if host header is absent/internal, isDemo: true store returns empty sitemap
    (headers as jest.Mock).mockReturnValue(new Map());
    (getActiveStore as jest.Mock).mockResolvedValue(DEMO_STORE);
    const demoStoreResult = await sitemap();
    expect(demoStoreResult).toEqual([]);
    expect(prisma.product.findMany).not.toHaveBeenCalled();
  });

  it('generates URLs for duplicated end-user store homepage, products, categories, articles, and landing pages', async () => {
    const result = await sitemap();

    const urls = result.map((item) => item.url);
    expect(urls).toContain('https://tokosaya.example');
    expect(urls).toContain('https://tokosaya.example/products');
    expect(urls).toContain('https://tokosaya.example/product/kopi-arabika');
    expect(urls).toContain('https://tokosaya.example/category/minuman');
    expect(urls).toContain('https://tokosaya.example/articles/manfaat-kopi');
    expect(urls).toContain('https://tokosaya.example/lp/promo-ramadhan');

    const lpEntry = result.find((item) => item.url === 'https://tokosaya.example/lp/promo-ramadhan');
    expect(lpEntry?.priority).toBe(0.9);
    expect(lpEntry?.changeFrequency).toBe('daily');
  });

  it('filters published products and landing pages scoped to active storeId', async () => {
    await sitemap();

    expect(prisma.product.findMany).toHaveBeenCalledWith({
      where: { storeId: CLIENT_STORE.id, isPublished: true, sandboxEnabled: false },
      select: { slug: true, updatedAt: true },
    });

    expect(prisma.landingPage.findMany).toHaveBeenCalledWith({
      where: { storeId: CLIENT_STORE.id, isPublished: true },
      select: { slug: true, updatedAt: true },
    });
  });

  it('returns empty array on unexpected database error', async () => {
    (getActiveStore as jest.Mock).mockRejectedValue(new Error('db crash'));

    const result = await sitemap();
    expect(result).toEqual([]);
  });
});
