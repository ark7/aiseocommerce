import { NextResponse } from 'next/server';
import { headers } from 'next/headers';
import { getActiveStore } from '@/lib/store';
import { extractRequestHost } from '@/lib/superAdminGuard';
import { isDemoOrNoIndexStore, isNoIndexHost } from '@/lib/seoIndexing';

export const dynamic = 'force-dynamic';

function buildRobotsTxt(params: {
  allow: string;
  disallow: string[];
  sitemap?: string;
}): string {
  const lines = [
    'User-Agent: *',
    `Allow: ${params.allow}`,
    ...params.disallow.map((path) => `Disallow: ${path}`),
  ];

  if (params.sitemap) {
    lines.push(`Sitemap: ${params.sitemap}`);
  }

  return `${lines.join('\n')}\n`;
}

function robotsTextResponse(body: string): NextResponse {
  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      Vary: 'Host',
    },
  });
}

export async function GET(request: Request): Promise<NextResponse> {
  let requestHost = '';
  try {
    requestHost = extractRequestHost(request) || extractRequestHost(headers());
  } catch {
    requestHost = '';
  }

  const demoOrInternalBody = buildRobotsTxt({
    allow: '/',
    disallow: ['/admin', '/api/', '/login', '/super-admin', '/billing'],
  });

  if (requestHost && isNoIndexHost(requestHost)) {
    return robotsTextResponse(demoOrInternalBody);
  }

  const store = await getActiveStore();
  if (!store || isDemoOrNoIndexStore(store, requestHost)) {
    return robotsTextResponse(demoOrInternalBody);
  }

  const rawDomain = store.domain;
  const resolvedDomain =
    rawDomain.endsWith('.local') &&
    requestHost &&
    requestHost !== 'localhost' &&
    requestHost !== '127.0.0.1'
      ? requestHost
      : rawDomain;

  const protocol =
    resolvedDomain.startsWith('localhost') || resolvedDomain.startsWith('127.0.0.1')
      ? 'http'
      : 'https';

  const clientBody = buildRobotsTxt({
    allow: '/',
    disallow: [
      '/admin',
      '/api/',
      '/login',
      '/register',
      '/cart',
      '/orders',
      '/billing',
      '/super-admin',
    ],
    sitemap: `${protocol}://${resolvedDomain}/sitemap.xml`,
  });

  return robotsTextResponse(clientBody);
}
