import React from 'react';
import { Download } from 'lucide-react';

interface TopNavProps {
  onExportStory: () => void;
}

const NAV_LINKS = [
  { href: '#overview', label: 'Overview' },
  { href: '#charts', label: 'Charts' },
  { href: '#drivers', label: 'Factors' },
  { href: '#story-desk', label: 'Story Desk' },
  { href: '#recommendations', label: 'Strategies' },
];

export const TopNav: React.FC<TopNavProps> = ({ onExportStory }) => {
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        <a
          href="#overview"
          className="font-display text-lg font-bold tracking-tight text-[#0F2447] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
        >
          AttritionLens
        </a>

        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="hover:text-[#0F2447] transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onExportStory}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-[#0F2447] text-white text-sm font-medium hover:bg-[#1A3668] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Export Story</span>
          </button>
        </div>
      </div>
    </header>
  );
};
