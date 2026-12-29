import { motion } from 'framer-motion';
import { ArrowUpRight, Mail, Music2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { sanitizeExternalUrl } from '../lib/urlSafety';
import type { ProfileSettings, SocialLinkItem } from '../types/portfolio';
import { SocialIcon } from './SocialIcons';
import { TypewriterRoles } from './TypewriterRoles';

interface HeroSectionProps {
  profile: ProfileSettings;
  socialLinks: SocialLinkItem[];
  isVisible?: boolean;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function HeroSection({ profile, socialLinks, isVisible = true }: HeroSectionProps) {
  const {
    hasTrack,
    trackTitle,
    isPlaying,
    isMuted,
    volume,
    currentTime,
    duration,
    togglePlayPause,
    toggleMute,
    setVolume,
  } = useMusic();

  const nameParts = profile.full_name.trim().split(/\s+/);
  const firstLine = nameParts.length > 1 ? nameParts.slice(0, -1).join(' ') : profile.hero_greeting;
  const secondLine = nameParts.length > 1 ? nameParts[nameParts.length - 1] : profile.full_name;

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="home"
      className="relative flex min-h-[100svh] items-center px-5 pb-28 pt-20 sm:px-8 md:pb-24 md:pt-28"
    >
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left: Bold white-over-electric-blue stacked headline exactly matching the video */}
        <div className="flex flex-col items-start text-left lg:col-span-7">
          {/* Subtle glowing greeting entrance with pulsing cyan indicator */}
          <motion.div
            initial={{ opacity: 0, x: -18 }}
            animate={isVisible ? { opacity: 1, x: 0 } : { opacity: 0, x: -18 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center gap-2.5"
          >
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-sky-300 shadow-[0_0_10px_rgba(56,189,248,0.95)]" />
            </span>
            <motion.p
              initial={{ opacity: 0, letterSpacing: '0.42em', filter: 'blur(4px)' }}
              animate={
                isVisible
                  ? { opacity: 1, letterSpacing: '0.24em', filter: 'blur(0px)' }
                  : { opacity: 0, letterSpacing: '0.42em', filter: 'blur(4px)' }
              }
              transition={{ duration: 1.15, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="text-xs font-semibold text-sky-300/95"
            >
              {profile.hero_greeting}
            </motion.p>
          </motion.div>

          {/* Per-letter cinematic masked reveal for Muhammad Rafif + subtle electric aura */}
          <div className="relative mt-2">
            <div
              aria-hidden="true"
              className="animate-hero-aura pointer-events-none absolute -inset-x-6 -inset-y-4 -z-10 rounded-full bg-[radial-gradient(ellipse_at_28%_65%,rgba(37,99,235,0.42),rgba(56,189,248,0.14)_45%,transparent_72%)] blur-2xl"
            />

            <h1
              aria-label={profile.full_name}
              className="font-display text-[clamp(2.85rem,7.2vw,5.1rem)] font-bold leading-[1.02] tracking-tight"
            >
              {/* First line (crisp pure white staggered letters) */}
              <span className="block overflow-hidden pb-1.5 -mb-1.5" aria-hidden="true">
                {Array.from(firstLine).map((char, i) => (
                  <motion.span
                    key={`f-${i}-${char}`}
                    initial={{ opacity: 0, y: '105%', rotateZ: 3, filter: 'blur(6px)' }}
                    animate={
                      isVisible
                        ? { opacity: 1, y: '0%', rotateZ: 0, filter: 'blur(0px)' }
                        : { opacity: 0, y: '105%', rotateZ: 3, filter: 'blur(6px)' }
                    }
                    transition={{
                      duration: 0.98,
                      delay: 0.14 + i * 0.06,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="inline-block text-white will-change-transform"
                  >
                    {char === ' ' ? '\u00A0' : char}
                  </motion.span>
                ))}
              </span>

              {/* Second line (luminous flowing electric-blue staggered letters) */}
              <span className="block overflow-hidden pb-2 -mb-2" aria-hidden="true">
                {Array.from(secondLine).map((char, i) => (
                  <motion.span
                    key={`s-${i}-${char}`}
                    initial={{ opacity: 0, y: '112%', scale: 0.9, filter: 'blur(8px)' }}
                    animate={
                      isVisible
                        ? { opacity: 1, y: '0%', scale: 1, filter: 'blur(0px)' }
                        : { opacity: 0, y: '112%', scale: 0.9, filter: 'blur(8px)' }
                    }
                    transition={{
                      duration: 1.08,
                      delay: 0.45 + i * 0.088,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="animate-electric-gradient inline-block bg-gradient-to-r from-[#1d63ff] via-[#7dd3fc] to-[#2563eb] bg-clip-text text-transparent drop-shadow-[0_0_30px_rgba(56,189,248,0.62)] will-change-transform"
                  >
                    {char === ' ' ? '\u00A0' : char}
                  </motion.span>
                ))}
              </span>
            </h1>
          </div>

          {/* Expanding electric accent underline with live laser-light scan */}
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            animate={isVisible ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }}
            transition={{ duration: 1.2, delay: 1.05, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: 'left center' }}
            className="relative mt-4 h-[2.5px] w-36 overflow-hidden rounded-full bg-gradient-to-r from-[#2563eb] via-[#38bdf8]/70 to-transparent shadow-[0_0_16px_rgba(56,189,248,0.75)]"
            aria-hidden="true"
          >
            <span className="animate-underline-scan absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white to-transparent" />
          </motion.div>

          {/* Live typewriter role animation */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            transition={{ duration: 0.95, delay: 0.85, ease: [0.22, 1, 0.36, 1] }}
          >
            <TypewriterRoles tagline={profile.tagline} active={isVisible} />
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
            transition={{ duration: 0.95, delay: 0.88, ease: [0.22, 1, 0.36, 1] }}
            className="mt-3 max-w-lg text-sm leading-relaxed text-slate-300 sm:text-[15px]"
          >
            Mahasiswa Program Studi Ilmu Komputer di Universitas Negeri Medan dengan minat pada
            teknologi informasi, pengembangan perangkat lunak, bisnis, dan pembuatan konten digital.
          </motion.p>

          {/* Exact paired buttons matching video: vivid blue primary + dark glass secondary */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: 0.95, delay: 1.18, ease: [0.22, 1, 0.36, 1] }}
            className="mt-7 flex flex-wrap items-center gap-3"
          >
            <button
              type="button"
              onClick={() => scrollTo('about')}
              className="btn-electric inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg px-6 text-sm font-semibold text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <span>About Me</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => scrollTo('contact')}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-6 text-sm font-medium text-slate-100 backdrop-blur-md transition-colors hover:border-sky-400/40 hover:bg-white/[0.08] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <span>Contact Me</span>
              <Mail className="h-4 w-4 text-slate-300" />
            </button>
          </motion.div>

          {/* FIND ME row matching the video exactly */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.95, delay: 1.35, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <span className="text-[11px] font-semibold tracking-[0.18em] text-slate-400">
              FIND ME
            </span>
            <div className="flex items-center gap-2">
              {socialLinks.map((social) => {
                const href = sanitizeExternalUrl(social.url);
                if (href) {
                  return (
                    <a
                      key={social.id}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.label || social.platform}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300 transition-colors hover:border-sky-400/45 hover:text-sky-300"
                    >
                      <SocialIcon platform={social.platform} className="h-4 w-4" />
                    </a>
                  );
                }
                return (
                  <button
                    key={social.id}
                    type="button"
                    onClick={() => scrollTo('contact')}
                    aria-label={social.platform}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/8 bg-white/[0.02] text-slate-500 transition-colors hover:border-white/20 hover:text-slate-300"
                  >
                    <SocialIcon platform={social.platform} className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
          </motion.div>
        </div>

        {/* Right: Sleek dark-glass Music Card styled identically to the video's right-side card */}
        <motion.div
          initial={{ opacity: 0, x: 32, scale: 0.95, filter: 'blur(8px)' }}
          animate={
            isVisible
              ? { opacity: 1, x: 0, scale: 1, filter: 'blur(0px)' }
              : { opacity: 0, x: 32, scale: 0.95, filter: 'blur(8px)' }
          }
          transition={{ duration: 1.2, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5"
        >
          <motion.div
            animate={isVisible ? { y: [0, -6, 0] } : { y: 0 }}
            transition={{ duration: 6.8, repeat: Infinity, ease: 'easeInOut' }}
            className="rounded-2xl border border-white/12 bg-[#081124]/84 p-5 shadow-[0_24px_65px_rgba(0,0,0,0.65),0_0_40px_-18px_rgba(37,99,235,0.45)] backdrop-blur-xl transition-colors hover:border-sky-400/30 sm:p-6"
          >
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">
              Soundtrack
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              {hasTrack
                ? 'Background soundtrack curated for this portfolio.'
                : 'No background music added yet.'}
            </p>

            {/* Inner dark audio player box matching the video's Spotify-style geometry */}
            <div className="mt-5 rounded-xl border border-white/10 bg-[#101828]/90 p-4">
              <div className="flex items-center gap-4">
                {/* Album cover square with subtle electric blue wave graphic & live glow ring */}
                <div className="relative h-16 w-16 shrink-0">
                  {isPlaying && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-1 rounded-xl bg-gradient-to-tr from-blue-600/60 via-sky-400/70 to-blue-500/40 blur-md animate-pulse"
                    />
                  )}
                  <div className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-lg bg-[radial-gradient(circle_at_30%_25%,#2563eb_0%,#0c204d_55%,#020612_100%)] shadow-inner ring-1 ring-white/10">
                    {isPlaying ? (
                      <div className="flex h-7 items-end gap-1" aria-hidden="true">
                        <span
                          className="animate-eq-bar h-full w-1.5 rounded-full bg-sky-200 shadow-[0_0_8px_rgba(125,211,252,0.85)]"
                          style={{ animationDuration: '0.92s', animationDelay: '0s' }}
                        />
                        <span
                          className="animate-eq-bar h-full w-1.5 rounded-full bg-white shadow-[0_0_10px_rgba(186,230,253,0.95)]"
                          style={{ animationDuration: '0.72s', animationDelay: '0.2s' }}
                        />
                        <span
                          className="animate-eq-bar h-full w-1.5 rounded-full bg-sky-300 shadow-[0_0_8px_rgba(56,189,248,0.85)]"
                          style={{ animationDuration: '1.08s', animationDelay: '0.4s' }}
                        />
                      </div>
                    ) : (
                      <Music2 className="h-7 w-7 text-sky-200/80 transition-transform duration-500" />
                    )}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-base font-bold text-white">
                    {trackTitle}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-400">
                    {profile.full_name}
                  </p>
                  <p className="mt-1.5 text-[11px] font-medium text-sky-300">
                    {!hasTrack ? 'Silent' : isPlaying ? 'Now Playing' : 'Paused'}
                  </p>
                </div>

                {/* Iconic large circular white Play/Pause button matching the video */}
                <button
                  type="button"
                  disabled={!hasTrack}
                  onClick={togglePlayPause}
                  aria-label={isPlaying ? 'Pause background music' : 'Play background music'}
                  className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-[#050c1f] shadow-lg transition-transform hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="h-4 w-4 translate-x-0.5 fill-current" />
                  )}
                </button>
              </div>

              {/* Progress bar for uploaded MP3 */}
              {hasTrack && (
                <div className="mt-4 space-y-1.5">
                  <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-sky-400 transition-[width] duration-150"
                      style={{
                        width:
                          duration > 0 ? `${Math.min(100, (currentTime / duration) * 100)}%` : '0%',
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between font-mono text-[10px] text-slate-400 tabular-nums">
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(duration)}</span>
                  </div>
                </div>
              )}

              {/* Visitor-only volume & mute row (zero track switcher) */}
              <div className="mt-4 flex items-center gap-3 border-t border-white/10 pt-3.5">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-white/5 text-slate-200 transition-colors hover:bg-white/10"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="h-4 w-4 text-slate-400" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-sky-300" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  aria-label="Volume"
                  className="neon-slider flex-1 cursor-pointer"
                />
                <span className="w-9 text-right font-mono text-[11px] text-slate-400 tabular-nums">
                  {Math.round((isMuted ? 0 : volume) * 100)}%
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
