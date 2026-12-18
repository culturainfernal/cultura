import React from 'react';
import { Instagram } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';

interface HeaderProps {
  isAdmin?: boolean;
  onOpenRedaccion?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ isAdmin = false, onOpenRedaccion }) => {
  return (
    <header className="fixed top-0 inset-x-0 z-40 bg-[#0A0A0A]/95 backdrop-blur-md border-b border-[#A89028]/55">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        <a
          href="#top"
          className="font-display text-2xl sm:text-3xl tracking-wider text-white hover:text-[#F5C800] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5C800]"
        >
          {SITE_CONFIG.brandName}
        </a>

        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-5 lg:gap-7 text-xs font-medium tracking-wider uppercase text-[#D1D1D1]"
        >
          <a
            href="#notas"
            className="hover:text-[#F5C800] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5C800]"
          >
            Notas
          </a>
          <a
            href="#agenda"
            className="hover:text-[#F5C800] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5C800]"
          >
            Agenda
          </a>
          <a
            href="#boletin"
            className="hover:text-[#F5C800] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5C800]"
          >
            Boletín
          </a>
          <a
            href="#destaca-tu-fecha"
            className="hover:text-[#F5C800] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5C800]"
          >
            Destacá tu fecha
          </a>
          {isAdmin && (
            <a
              href="/redaccion"
              onClick={(e) => {
                if (onOpenRedaccion) {
                  e.preventDefault();
                  onOpenRedaccion();
                }
              }}
              className="text-[#F5C800] font-bold hover:underline transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F5C800]"
            >
              Panel Redacción
            </a>
          )}
        </nav>

        <a
          href={SITE_CONFIG.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Seguinos en Instagram @culturainfernal"
          className="inline-flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium text-[#F5C800] border border-[#A89028]/70 hover:bg-[#F5C800] hover:text-[#0A0A0A] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C800]"
        >
          <Instagram className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{SITE_CONFIG.instagramHandle}</span>
        </a>
      </div>
    </header>
  );
};
