import React from 'react';
import { ArrowLeft, Compass, Sparkles } from 'lucide-react';
import { PageId } from '../types/game';

interface GameHeaderProps {
  currentPage: PageId;
  pageTitle: string;
  shards: number;
  level: number;
  onNavigate: (page: PageId) => void;
}

const HUB_NAV: { id: PageId; label: string }[] = [
  { id: 'selection', label: 'Unicorns' },
  { id: 'customization', label: 'Studio' },
  { id: 'worlds', label: 'Realms' },
  { id: 'missions', label: 'Missions' },
  { id: 'powerups', label: 'Armory' },
];

export const GameHeader: React.FC<GameHeaderProps> = ({
  currentPage,
  pageTitle,
  shards,
  level,
  onNavigate,
}) => {
  return (
    <header className="relative z-20 flex items-center justify-between gap-6 px-5 md:px-8 py-3.5 bg-[#080b16]/92 border-b border-white/10">
      {/* Zone 1: Back / Brand */}
      <div className="flex items-center gap-4 min-w-0">
        <button
          type="button"
          onClick={() => onNavigate('menu')}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Menu
        </button>
        <h1 className="font-display text-base md:text-lg font-semibold tracking-wide text-slate-100 truncate">
          {pageTitle}
        </h1>
      </div>

      {/* Zone 2: Clean single-line text links */}
      <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
        {HUB_NAV.map((item) => {
          const active = currentPage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer ${
                active
                  ? 'text-cyan-300 border-b border-cyan-400'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Shards & Play Action */}
      <div className="flex items-center gap-4 shrink-0">
        <div className="flex items-center gap-3 text-xs text-slate-300 whitespace-nowrap">
          <span className="inline-flex items-center gap-1.5 font-mono-num font-semibold text-cyan-300">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            {shards.toLocaleString()}
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="font-mono-num text-slate-300">Lv.{level}</span>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('gameplay')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5" />
          Ride Now
        </button>
      </div>
    </header>
  );
};
