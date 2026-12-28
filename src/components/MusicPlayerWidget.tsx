import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Music2, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { useMusic } from '../context/MusicContext';

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Compact owner-locked background music widget.
 * Visitors can ONLY enable/disable, play/pause, mute/unmute, and adjust volume.
 * They cannot select, switch, or upload tracks.
 */
export function MusicPlayerWidget() {
  const {
    hasTrack,
    isDefaultAmbient,
    trackTitle,
    isPlaying,
    isMuted,
    volume,
    currentTime,
    duration,
    playbackError,
    togglePlayPause,
    toggleMute,
    setVolume,
    disableMusic,
  } = useMusic();

  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] right-4 z-40 md:bottom-6 md:right-6">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="glass-panel mb-3 w-[min(18rem,calc(100vw-2rem))] rounded-2xl p-4 shadow-2xl shadow-blue-950/60"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-sky-300">Background Audio</p>
                <p className="mt-0.5 truncate text-sm font-semibold text-white">
                  {hasTrack ? trackTitle : 'No track uploaded yet'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close music controls"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {hasTrack ? (
              <div className="mt-4 space-y-3">
                {/* Progress readout (only for uploaded MP3 file) */}
                {!isDefaultAmbient && (
                  <div className="space-y-1.5">
                    <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-sky-400 transition-[width] duration-150"
                        style={{ width: duration > 0 ? `${Math.min(100, (currentTime / duration) * 100)}%` : '0%' }}
                      />
                    </div>
                    <div className="flex items-center justify-between font-mono text-[11px] text-slate-400 tabular-nums">
                      <span>{formatTime(currentTime)}</span>
                      <span>{formatTime(duration)}</span>
                    </div>
                  </div>
                )}

                {/* Play / Pause & Volume */}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    aria-label={isPlaying ? 'Pause music' : 'Play music'}
                    className="btn-electric flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-white"
                  >
                    {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-0.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute music' : 'Mute music'}
                    className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-sky-400/20 bg-slate-900/60 text-slate-200 transition-colors hover:border-sky-400/40 hover:text-white"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="h-4 w-4 text-slate-400" />
                    ) : (
                      <Volume2 className="h-4 w-4 text-sky-300" />
                    )}
                  </button>

                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={isMuted ? 0 : volume}
                      onChange={(e) => setVolume(Number(e.target.value))}
                      aria-label="Music volume"
                      className="neon-slider w-full cursor-pointer"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-slate-400">
                    {isPlaying ? 'Playing' : 'Paused'} ·{' '}
                    {isDefaultAmbient ? 'Built-in ambient' : 'Owner curated'}
                  </span>
                  <button
                    type="button"
                    onClick={disableMusic}
                    className="cursor-pointer text-[11px] font-medium text-sky-300 transition-colors hover:text-sky-200"
                  >
                    Turn off
                  </button>
                </div>

                {playbackError && <p className="text-xs text-amber-300">{playbackError}</p>}
              </div>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                Background soundtrack curated by the portfolio owner.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact single trigger button — keeps mobile sticky chrome minimal */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle background music controls"
          className={`glass-panel flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-3.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
            isPlaying ? 'border-sky-400/50 text-sky-200 shadow-lg shadow-blue-600/30' : 'text-slate-200 hover:border-sky-400/35'
          }`}
        >
          <Music2 className={`h-4 w-4 shrink-0 ${isPlaying ? 'text-sky-300' : 'text-slate-400'}`} />
          <span className="hidden sm:inline whitespace-nowrap">
            {isPlaying ? 'Music On' : hasTrack ? 'Music' : 'Audio'}
          </span>
        </button>
      </div>
    </div>
  );
}
