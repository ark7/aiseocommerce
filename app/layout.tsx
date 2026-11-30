import type { Metadata } from 'next';
import './globals.css';
import { getActiveStore } from '@/lib/store';
import CookieConsentBanner from '@/components/CookieConsentBanner';
import MasterThirdPartyTracker from '@/components/MasterThirdPartyTracker';
import { ThemeProvider } from '@/components/ThemeProvider';
import { cookies, headers } from 'next/headers';
import Link from 'next/link';
import { isControlPlaneEnabled } from '@/lib/superAdminGuard';
import { getIPAddress } from '@/lib/ip';
import {
  resolveTurnstileConfig,
  TURNSTILE_PASS_COOKIE,
  verifyTurnstilePassToken,
} from '@/lib/turnstile';
import GlobalPublicTurnstileGuard from '@/components/security/GlobalPublicTurnstileGuard';
import GlobalClickDebounceGuard from '@/components/GlobalClickDebounceGuard';
import StoreSuspendedNotice from '@/components/StoreSuspendedNotice';
import { evaluateStoreSuspensionState } from '@/lib/licenseBilling';
import { getStoreRobotsMetadata } from '@/lib/seoIndexing';

export async function generateMetadata(): Promise<Metadata> {
  const store = await getActiveStore();
  const s = store?.settings;

  const title = s?.defaultSeoTitle || store?.name || 'AI SEO E-Commerce SaaS';
  const description = s?.defaultSeoDescription || s?.tagline || 'Platform E-Commerce SaaS dengan SEO Friendly, Keamanan Tinggi, dan Fitur Lengkap';

  let requestHost: string | null = null;
  try {
    const headerList = headers();
    const rawHost = headerList.get('x-forwarded-host') || headerList.get('host');
    const cleaned = rawHost?.split(':')[0]?.trim().toLowerCase();
    if (cleaned && cleaned !== 'localhost' && cleaned !== '127.0.0.1') {
      requestHost = cleaned;
    }
  } catch {
    // Ignore outside request context
  }

  const rawDomain = store?.domain || process.env.DEFAULT_STORE_DOMAIN || 'demo.larisdari.web.id';
  const domain = rawDomain.endsWith('.local') && requestHost ? requestHost : rawDomain;
  const siteUrl = domain.startsWith('localhost') || domain.startsWith('127.0.0.1')
    ? `http://${domain}`
    : `https://${domain}`;
  const customFavicon = s?.favicon?.trim() || null;

  return {
    title: {
      default: title,
      template: `%s | ${store?.name || 'Toko Online'}`,
    },
    description,
    keywords: 'e-commerce, belanja online, toko online, produk berkualitas',
    metadataBase: new URL(siteUrl),
    robots: getStoreRobotsMetadata(store, { requestHost }),
    openGraph: {
      title,
      description,
      url: siteUrl,
      siteName: store?.name || 'Toko Online',
      locale: 'id_ID',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
    icons: customFavicon
      ? {
          icon: customFavicon,
          shortcut: customFavicon,
          apple: customFavicon,
        }
      : {
          icon: [
            { url: '/favicon.ico', sizes: 'any' },
            { url: '/favicon.svg', type: 'image/svg+xml' },
            { url: '/favicon-48.png', sizes: '48x48', type: 'image/png' },
            { url: '/favicon-192.png', sizes: '192x192', type: 'image/png' },
          ],
          shortcut: '/favicon.ico',
          apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
        },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const store = await getActiveStore();
  const primaryColor = store?.settings?.primaryColor || '#4F46E5';
  const fontFamily = store?.settings?.fontFamily || 'inter';

  let previewDomain: string | null = null;
  if (isControlPlaneEnabled()) {
    try {
      previewDomain = cookies().get('preview_store_domain')?.value || null;
    } catch {
      // ignore
    }
  }

  const turnstileConfig = resolveTurnstileConfig(store?.settings);
  let isTurnstileVerified = false;
  if (turnstileConfig.enabled && turnstileConfig.siteKey) {
    try {
      const passCookie = cookies().get(TURNSTILE_PASS_COOKIE)?.value;
      const clientIp = getIPAddress({ headers: headers() } as unknown as Request);
      isTurnstileVerified = verifyTurnstilePassToken(passCookie, clientIp);
    } catch {
      // ignore outside request context
    }
  }

  let requestPathname = '/';
  try {
    requestPathname = headers().get('x-pathname') || '/';
  } catch {
    requestPathname = '/';
  }

  const bypassSuspensionGate =
    requestPathname.startsWith('/super-admin') ||
    requestPathname.startsWith('/billing') ||
    requestPathname.startsWith('/api') ||
    requestPathname.startsWith('/_next');

  const suspensionState = !bypassSuspensionGate
    ? evaluateStoreSuspensionState(store as any)
    : { isSuspended: false, effectiveStatus: 'ACTIVE', reason: null };

  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var stored = localStorage.getItem('theme');
                  var isDark = stored === 'dark' || (!stored && window.matchMedia('(prefers-color-scheme: dark)').matches);
                  if (isDark) {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
        <style
          dangerouslySetInnerHTML={{
            __html: `:root { --brand-primary: ${primaryColor}; }`,
          }}
        />
      </head>
      <body className={`font-${fontFamily} antialiased bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 transition-colors duration-150`}>
        <ThemeProvider>
          {previewDomain && (
            <div className="bg-amber-500 text-slate-950 px-4 py-2 text-xs font-semibold flex items-center justify-between sticky top-0 z-50 shadow-md">
              <div className="flex items-center gap-2">
                <span className="bg-slate-950 text-amber-400 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
                  PREVIEW MODE
                </span>
                <span>
                  Sedang mempratinjau Toko: <strong>{store?.name || previewDomain}</strong> (domain:{' '}
                  {previewDomain})
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Link href="/super-admin" className="underline hover:text-slate-900">
                  Panel Super-Admin &rarr;
                </Link>
                <a
                  href="/api/super-admin/preview?clear=true"
                  className="bg-slate-950 text-white px-2.5 py-1 rounded hover:bg-slate-800 text-[11px]"
                >
                  Tutup Preview &times;
                </a>
              </div>
            </div>
          )}
          {suspensionState.isSuspended ? (
            <StoreSuspendedNotice
              storeName={store?.name}
              domain={store?.domain}
              effectiveStatus={suspensionState.effectiveStatus}
              reason={suspensionState.reason}
              billingPortalToken={(store as any)?.billingPortalToken}
            />
          ) : (
            <>
              {children}
              <GlobalClickDebounceGuard />
              <MasterThirdPartyTracker storeDomain={store?.domain} storeName={store?.name} />
              <GlobalPublicTurnstileGuard
                siteKey={turnstileConfig.siteKey}
                initiallyVerified={isTurnstileVerified}
                storeDomain={store?.domain}
              />
              <CookieConsentBanner
                enabled={store?.settings?.cookieConsentEnabled ?? true}
                title={store?.settings?.cookieConsentTitle}
                text={store?.settings?.cookieConsentText}
              />
            </>
          )}
        </ThemeProvider>
      </body>
    </html>
  );
}
