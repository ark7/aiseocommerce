'use client';

import React, { useEffect } from 'react';

export type SuperAdminTab = 'orders' | 'payments' | 'list' | 'duplicate';

export const SUPER_ADMIN_NAV_META: Record<
  SuperAdminTab,
  { label: string; shortLabel: string; icon: string; title: string; subtitle: string }
> = {
  orders: {
    label: 'Pesanan Lisensi',
    shortLabel: 'Pesanan Lisensi',
    icon: '🛒',
    title: 'Manajemen Pesanan Lisensi',
    subtitle: 'Pantau order masuk dari larisdari.web.id, atur setup toko, & kirim notifikasi Web Live.',
  },
  payments: {
    label: 'Approval Pembayaran',
    shortLabel: 'Approval Bayar',
    icon: '💳',
    title: 'Antrean Approval Bukti Pembayaran',
    subtitle: 'Verifikasi bukti transfer order awal, perpanjangan bulanan, & penebusan lisensi 6 bulan.',
  },
  list: {
    label: 'Website & Langganan',
    shortLabel: 'Website & Langganan',
    icon: '📋',
    title: 'Daftar Website & Status Langganan',
    subtitle: 'Kelola masa aktif bulanan, tier infrastruktur, penebusan lisensi, atau nonaktifkan layanan.',
  },
  duplicate: {
    label: 'Duplikasi Website',
    shortLabel: 'Duplikasi Website',
    icon: '➕',
    title: 'Wizard Duplikasi Website Pelanggan',
    subtitle: 'Siapkan toko online mandiri lengkap dengan 7 grup konfigurasi dalam satu langkah.',
  },
};

interface SuperAdminSidebarProps {
  activeTab: SuperAdminTab;
  onSelectTab: (tab: SuperAdminTab) => void;
  ownerEmail: string;
  tenantsCount: number;
  pendingPaymentsCount: number;
  onOpenSecretTool: () => void;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ORDER: SuperAdminTab[] = ['orders', 'payments', 'list', 'duplicate'];

export default function SuperAdminSidebar({
  activeTab,
  onSelectTab,
  ownerEmail,
  tenantsCount,
  pendingPaymentsCount,
  onOpenSecretTool,
  onLogout,
  mobileOpen,
  onCloseMobile,
}: SuperAdminSidebarProps) {
  useEffect(() => {
    if (!mobileOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileOpen, onCloseMobile]);

  const handleSelect = (tab: SuperAdminTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const renderSidebarContent = (isMobileDrawer: boolean) => (
    <div className="flex flex-col h-full bg-slate-900 text-white">
      {/* Brand & Owner Header */}
      <div className="p-5 border-b border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-lg shrink-0">
              ⚡
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm tracking-tight text-white truncate">
                  Super-Admin
                </span>
                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] px-1.5 py-0.5 rounded-full font-bold shrink-0">
                  OWNER
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate mt-0.5" title={ownerEmail}>
                {ownerEmail || 'Owner Control Plane'}
              </p>
            </div>
          </div>

          {isMobileDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup menu sidebar"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 text-lg leading-none"
            >
              &times;
            </button>
          )}
        </div>
      </div>

      {/* Main Navigation */}
      <nav aria-label="Menu Super-Admin" className="flex-1 p-3.5 space-y-1.5 overflow-y-auto">
        <div className="px-3 pt-1 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Menu Utama
        </div>
        {NAV_ORDER.map((tabKey) => {
          const item = SUPER_ADMIN_NAV_META[tabKey];
          const isActive = activeTab === tabKey;

          return (
            <button
              key={tabKey}
              type="button"
              onClick={() => handleSelect(tabKey)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition text-left ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/90 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span aria-hidden="true" className="text-base leading-none shrink-0">
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </span>

              {tabKey === 'payments' && pendingPaymentsCount > 0 && (
                <span className="bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full text-[11px] font-extrabold shrink-0">
                  {pendingPaymentsCount}
                </span>
              )}

              {tabKey === 'list' && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                    isActive
                      ? 'bg-indigo-500/50 text-white'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {tenantsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Utilities & Account Footer */}
      <div className="mt-auto p-3.5 border-t border-slate-800 space-y-1.5">
        <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Utilitas &amp; Akun
        </div>
        <button
          type="button"
          onClick={() => {
            onOpenSecretTool();
            onCloseMobile();
          }}
          title="Generator Instan Kunci Rahasia JWT_SECRET & CRON_SECRET"
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 border border-amber-500/30 transition text-left"
        >
          <span aria-hidden="true">🔑</span>
          <span>Tool Kunci Rahasia</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onLogout();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-red-300 hover:bg-red-950/60 border border-red-900/40 transition text-left"
        >
          <span aria-hidden="true">🚪</span>
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-slate-800 bg-slate-900 z-20">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Slide-Over Left Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Navigasi Super-Admin">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full border-r border-slate-800 shadow-2xl z-10">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
