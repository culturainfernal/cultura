import React from 'react';
import { ExternalLink, Instagram, Lock, Youtube } from 'lucide-react';
import { SITE_CONFIG } from '../config/site';

interface FooterProps {
  isAdmin?: boolean;
  onOpenRedaccion?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ isAdmin = false, onOpenRedaccion }) => {
  return (
    <footer className="border-t border-[#A89028]/45 bg-[#080808] py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <span className="font-display text-3xl text-white tracking-wider">
            {SITE_CONFIG.brandName}
          </span>
          <p className="mt-1.5 text-xs text-[#D1D1D1] max-w-md leading-relaxed">
            Medio digital cultural especializado en música, teatro y cine independiente. Curaduría
            editorial para descubrir fechas y proyectos autogestivos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#D1D1D1]">
          <a
            href={SITE_CONFIG.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[#F5C800] hover:underline whitespace-nowrap"
          >
            <Instagram className="w-4 h-4" aria-hidden="true" />
            <span>{SITE_CONFIG.instagramHandle}</span>
          </a>
          <a
            href={SITE_CONFIG.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-[#F5C800] transition-colors whitespace-nowrap"
          >
            <Youtube className="w-4 h-4" aria-hidden="true" />
            <span>YouTube</span>
          </a>
          <a
            href={SITE_CONFIG.editorialSiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-[#F5C800] transition-colors whitespace-nowrap"
          >
            <span>Archivo histórico</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
          {onOpenRedaccion && (
            <button
              type="button"
              onClick={onOpenRedaccion}
              className="inline-flex items-center gap-1.5 text-[#D1D1D1]/70 hover:text-[#F5C800] transition-colors whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isAdmin ? 'Redacción activa' : 'Acceso Redacción'}</span>
            </button>
          )}
        </div>
      </div>
    </footer>
  );
};
