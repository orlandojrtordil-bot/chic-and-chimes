import type { ReactNode } from 'react';
import { useState } from 'react';

interface StaffLayoutProps {
  children?: ReactNode;
  title?: string;
  breadcrumb?: string;
}

export function StaffLayout({ children, breadcrumb }: StaffLayoutProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#FAF8F6] overflow-x-hidden">
      {breadcrumb && (
        <header className="border-b border-[#E8E2DC] bg-white px-6 py-3 text-sm text-[#5C544E] flex items-center justify-between">
          {breadcrumb}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="lg:hidden p-2 rounded-md hover:bg-[#F3F1EF] transition-colors"
            aria-controls="mobile-menu"
            aria-expanded={isMenuOpen}
          >
            <svg
              className="h-6 w-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path d="M3 12l2-2m6 6l2-2m6 6l2-2m-6-6l2 2m6-6l2 2m-6-6l2 2" />
            </svg>
          </button>
        </header>
      )}

      <main className="pt-6">
        {breadcrumb && isMenuOpen && (
          <nav className="fixed inset-0 bg-white/99 backdrop-blur-md border-r border-[#E8E2DC] px-6 py-6 flex flex-col gap-4 z-50">
            <button
              onClick={() => setIsMenuOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-[#F3F1EF] transition-colors"
            >
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path d="M6 18l6-6-6-6M6 6l6 6-6 6" />
              </svg>
            </button>
            {/* Navigation links would be added per-page */}
          </nav>
        )}

        {children}
      </main>
    </div>
  );
}