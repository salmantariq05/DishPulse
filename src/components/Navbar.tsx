import { useState } from 'react';

export type AppRoute = 'overview' | 'explorer' | 'pulse' | 'detail' | 'compare';

interface NavbarProps {
  currentRoute: AppRoute;
  compareCount: number;
  onNavigate: (route: AppRoute) => void;
}

export function Navbar({ currentRoute, compareCount, onNavigate }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { route: AppRoute; label: string }[] = [
    { route: 'overview', label: 'Overview' },
    { route: 'explorer', label: 'Dish Explorer' },
    { route: 'pulse', label: 'Live Branch Pulse' },
    { route: 'detail', label: 'Dish Detail' },
    { route: 'compare', label: compareCount > 0 ? `Compare (${compareCount})` : 'Compare' },
  ];

  const handleNav = (route: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 bg-surface/90 backdrop-blur-md border-b border-outline-variant">
      <div className="max-w-7xl mx-auto px-page-margin h-20 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded shrink-0"
        >
          <span className="w-3 h-3 rounded-full bg-primary" aria-hidden="true" />
          <span className="font-headline text-title-lg tracking-wide text-on-surface whitespace-nowrap">
            DISHPULSE
          </span>
        </button>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
          {navItems.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNav(item.route)}
                className={`font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm ${
                  active
                    ? 'text-primary border-b-2 border-primary pb-1'
                    : 'text-on-surface-variant hover:text-on-surface pb-1 border-b-2 border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container border border-outline-variant font-mono text-mono-sm text-on-surface-variant whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-tertiary" aria-hidden="true" />
            <span>DEMO DATA • Illustrative Feed</span>
          </span>

          <button
            type="button"
            onClick={() => handleNav('explorer')}
            className="hidden sm:inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary font-label text-label-lg transition-colors duration-state-change hover:bg-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap shrink-0"
          >
            <span>Explore Dishes</span>
          </button>

          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden w-10 h-10 inline-flex items-center justify-center rounded-lg bg-surface-container border border-outline-variant text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-outline-variant bg-surface-container-lowest px-page-margin py-4 flex flex-col gap-2"
        >
          {navItems.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNav(item.route)}
                className={`w-full text-left px-3 py-2.5 rounded-lg font-label text-label-lg transition-colors ${
                  active
                    ? 'bg-primary-container/50 text-primary'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
