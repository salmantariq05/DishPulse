import type { AppRoute } from './Navbar';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-outline-variant bg-surface-container-lowest">
      <div className="max-w-7xl mx-auto px-page-margin py-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-headline text-title-md text-on-surface">DISHPULSE</span>
          <span className="font-body text-body-md text-on-surface-variant">
            DEMO DATA prototype. Sample counts, live ratings, and branch feeds are simulated for illustration; submitted check-ins persist locally.
          </span>
        </div>

        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => onNavigate('explorer')}
            className="font-label text-label-sm text-on-surface-variant hover:text-on-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
          >
            Dish Explorer
          </button>
          <button
            type="button"
            onClick={() => onNavigate('pulse')}
            className="font-label text-label-sm text-on-surface-variant hover:text-on-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
          >
            Live Branch Pulse
          </button>
          <button
            type="button"
            onClick={() => onNavigate('detail')}
            className="font-label text-label-sm text-on-surface-variant hover:text-on-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
          >
            Dish Detail
          </button>
          <button
            type="button"
            onClick={() => onNavigate('compare')}
            className="font-label text-label-sm text-on-surface-variant hover:text-on-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
          >
            Compare
          </button>
        </div>
      </div>
    </footer>
  );
}
