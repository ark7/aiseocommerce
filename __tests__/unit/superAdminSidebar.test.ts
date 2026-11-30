import fs from 'fs';
import path from 'path';
import { SUPER_ADMIN_NAV_META } from '@/components/super-admin/SuperAdminSidebar';

describe('Super-Admin Control Plane Left Sidebar Layout', () => {
  const repoRoot = process.cwd();
  const sidebarPath = path.join(repoRoot, 'components', 'super-admin', 'SuperAdminSidebar.tsx');
  const pagePath = path.join(repoRoot, 'app', 'super-admin', 'page.tsx');

  it('defines metadata for all 4 Control Plane tabs', () => {
    expect(Object.keys(SUPER_ADMIN_NAV_META)).toEqual([
      'orders',
      'payments',
      'list',
      'duplicate',
    ]);
    for (const meta of Object.values(SUPER_ADMIN_NAV_META)) {
      expect(meta.label.length).toBeGreaterThan(2);
      expect(meta.title.length).toBeGreaterThan(4);
      expect(meta.subtitle.length).toBeGreaterThan(10);
    }
  });

  it('renders all primary navigation menus, secret tool, and logout inside the left sidebar component', () => {
    const sidebarSrc = fs.readFileSync(sidebarPath, 'utf8');
    expect(sidebarSrc).toContain('<aside');
    expect(sidebarSrc).toContain('aria-label="Menu Super-Admin"');
    expect(sidebarSrc).toContain('Tool Kunci Rahasia');
    expect(sidebarSrc).toContain('Keluar');
    expect(sidebarSrc).toContain('lg:hidden');
    expect(sidebarSrc).toContain('lg:sticky lg:top-0 lg:h-screen');
  });

  it('places SuperAdminSidebar cleanly on the left without top horizontal navigation header in page.tsx', () => {
    const pageSrc = fs.readFileSync(pagePath, 'utf8');
    expect(pageSrc).toContain('<SuperAdminSidebar');
    expect(pageSrc).toContain('SUPER_ADMIN_NAV_META[activeTab]');
    expect(pageSrc).not.toContain('bg-slate-900 text-white border-b border-slate-800 sticky top-0');
  });
});
