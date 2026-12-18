import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MusicTrack, PageId } from '../types/game';

interface MusicBarProps {
  currentPage: PageId;
  pageTracks: MusicTrack[];
  activeTrack: MusicTrack;
  isPlaying: boolean;
  volume: number;
  muted: boolean;
  onTogglePlay: () => void;
  onSelectTrack: (track: MusicTrack) => void;
  onPrev: () => void;
  onNext: () => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
}

export const MusicBar: React.FC<MusicBarProps> = ({
  pageTracks,
  activeTrack,
  isPlaying,
  volume,
  muted,
  onTogglePlay,
  onSelectTrack,
  onPrev,
  onNext,
  onVolumeChange,
  onToggleMute,
}) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 w-[min(920px,94vw)] pointer-events-auto">
      {/* Collapsible 5-Track Selector Drawer */}
      {expanded && (
        <div className="mb-2 p-3 rounded-xl bg-[#090d1a]/95 border border-white/12 shadow-2xl">
          <div className="flex items-center justify-between mb-2.5 px-1">
            <span className="text-xs font-medium text-slate-300">
              Page Soundtrack · 5 Selectable Genres
            </span>
            <span className="text-xs text-slate-400 font-mono-num">
              {activeTrack.bpm} BPM · {activeTrack.mood}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            {pageTracks.map((track) => {
              const selected = track.id === activeTrack.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onSelectTrack(track)}
                  className={`text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-cyan-500/18 border-cyan-400/60 text-slate-100'
                      : 'bg-white/4 border-white/8 text-slate-300 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <div className="text-[11px] font-semibold text-cyan-300 truncate">
                    {track.categoryLabel}
                  </div>
                  <div className="text-xs font-medium text-slate-100 truncate mt-0.5">
                    {track.title}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Compact Bottom Audio Bar */}
      <div className="flex items-center justify-between gap-3 px-4 py-2 rounded-xl bg-[#090d1a]/94 border border-white/12 shadow-xl">
        <div className="flex items-center gap-3 min-w-0">
          <Music2 className="w-4 h-4 text-cyan-400 shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-100 truncate">
                {activeTrack.title}
              </span>
              <span aria-hidden="true" className="text-slate-600 hidden sm:inline">·</span>
              <span className="text-cyan-300 hidden sm:inline whitespace-nowrap">
                {activeTrack.categoryLabel}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous track"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause music' : 'Play music'}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition-colors cursor-pointer"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Next track"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          <div className="hidden md:flex items-center gap-2 pl-2 ml-1 border-l border-white/10">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute music' : 'Mute music'}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              {muted || volume === 0 ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={muted ? 0 : volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              aria-label="Music volume"
              className="w-20 accent-cyan-400 cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/6 hover:bg-white/12 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer ml-1"
          >
            Tracks
            {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
};
