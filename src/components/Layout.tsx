import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Plus, Search, BookOpen, Menu, X } from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

const navigation = [
  { name: 'Dashboard', href: '/', icon: Home },
  { name: 'Create Record', href: '/create', icon: Plus },
  { name: 'Search Records', href: '/search', icon: Search },
];

const Layout = ({ children }: LayoutProps) => {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href === '/' ? location.pathname === '/' : location.pathname.startsWith(href);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {/* Sticky top navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            {/* Brand */}
            <Link to="/" className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-white">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-base font-bold tracking-tight text-slate-900">
                  CorpusMeta Editor
                </span>
                <span className="hidden text-[11px] font-medium uppercase tracking-wider text-slate-500 sm:block">
                  MIMALT
                </span>
              </span>
            </Link>

            {/* Desktop navigation */}
            <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
              {navigation.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 ${
                      active
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.name}
                  </Link>
                );
              })}
              <Link to="/create" className="btn-primary ml-2">
                <Plus className="h-4 w-4" aria-hidden="true" />
                New Record
              </Link>
            </nav>

            {/* Mobile: CTA + hamburger */}
            <div className="flex items-center gap-2 md:hidden">
              <Link to="/create" className="btn-primary !px-3 !py-1.5 text-xs">
                <Plus className="h-4 w-4" aria-hidden="true" />
                New
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen((o) => !o)}
                aria-expanded={mobileOpen}
                aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white p-2 text-slate-600 transition-all duration-150 hover:bg-slate-50"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile collapsible menu */}
        {mobileOpen && (
          <nav className="border-t border-slate-200 bg-white md:hidden" aria-label="Mobile navigation">
            <div className="mx-auto max-w-7xl space-y-1 px-4 py-3 sm:px-6">
              {navigation.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150 ${
                      active
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {/* Main content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {children}
      </main>

      {/* Understated footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 text-center text-xs text-slate-500 sm:px-6 lg:px-8">
          <p className="font-medium text-slate-600">
            MIMALT: Makaru Institute for Modern Assyrian Language Technologies
          </p>
          <p className="mt-1">
            An initiative by{' '}
            <a
              href="https://sparksoftsystems.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-blue-700 transition-colors duration-150 hover:text-blue-600"
            >
              Sparksoft Systems
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
