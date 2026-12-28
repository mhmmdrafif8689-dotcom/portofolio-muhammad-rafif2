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
    isDefaultAmbient,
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
      className="relative flex min-h-[100svh] items-center px-5 pb-20 pt-24 sm:px-8 md:pb-24 md:pt-28"
    >
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left: Bold white-over-electric-blue stacked headline exactly matching the video */}
        <div className="flex flex-col items-start text-left lg:col-span-7">
          <motion.p
            initial={{ opacity: 0, y: 16, letterSpacing: '0.36em' }}
            animate={
              isVisible
                ? { opacity: 1, y: 0, letterSpacing: '0.22em' }
                : { opacity: 0, y: 16, letterSpacing: '0.36em' }
            }
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="text-xs font-semibold text-sky-300/90"
          >
            {profile.hero_greeting}
          </motion.p>

          <h1 className="mt-2 font-display text-[clamp(2.85rem,7.2vw,5.1rem)] font-bold leading-[0.98] tracking-tight">
            <motion.span
              initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }}
              animate={
                isVisible
                  ? { opacity: 1, y: 0, filter: 'blur(0px)' }
                  : { opacity: 0, y: 30, filter: 'blur(10px)' }
              }
              transition={{ duration: 0.72, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="block text-white"
            >
              {firstLine}
            </motion.span>
            <motion.span
              initial={{ opacity: 0, y: 34, filter: 'blur(12px)' }}
              animate={
                isVisible
                  ? { opacity: 1, y: 0, filter: 'blur(0px)' }
                  : { opacity: 0, y: 34, filter: 'blur(12px)' }
              }
              transition={{ duration: 0.78, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="animate-electric-gradient block bg-gradient-to-r from-[#1d63ff] via-[#38bdf8] to-[#2563eb] bg-clip-text text-transparent drop-shadow-[0_0_36px_rgba(37,99,235,0.5)]"
            >
              {secondLine}
            </motion.span>
          </h1>

          {/* Expanding electric accent underline */}
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            animate={isVisible ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }}
            transition={{ duration: 0.65, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: 'left center' }}
            className="mt-4 h-[2px] w-28 rounded-full bg-gradient-to-r from-[#2563eb] via-[#38bdf8] to-transparent shadow-[0_0_16px_rgba(56,189,248,0.85)]"
            aria-hidden="true"
          />

          {/* Live typewriter role animation */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: 0.5, delay: 0.36 }}
          >
            <TypewriterRoles tagline={profile.tagline} active={isVisible} />
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 18, filter: 'blur(4px)' }}
            animate={
              isVisible
                ? { opacity: 1, y: 0, filter: 'blur(0px)' }
                : { opacity: 0, y: 18, filter: 'blur(4px)' }
            }
            transition={{ duration: 0.62, delay: 0.44, ease: [0.16, 1, 0.3, 1] }}
            className="mt-3 max-w-lg text-sm leading-relaxed text-slate-300 sm:text-[15px]"
          >
            Mahasiswa Program Studi Ilmu Komputer di Universitas Negeri Medan dengan minat pada
            teknologi informasi, pengembangan perangkat lunak, bisnis, dan pembuatan konten digital.
          </motion.p>

          {/* Exact paired buttons matching video: vivid blue primary + dark glass secondary */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
            transition={{ duration: 0.55, delay: 0.52, ease: [0.16, 1, 0.3, 1] }}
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
            initial={{ opacity: 0, y: 14 }}
            animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            transition={{ duration: 0.5, delay: 0.6 }}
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
          initial={{ opacity: 0, x: 32, scale: 0.95, filter: 'blur(6px)' }}
          animate={
            isVisible
              ? { opacity: 1, x: 0, scale: 1, filter: 'blur(0px)' }
              : { opacity: 0, x: 32, scale: 0.95, filter: 'blur(6px)' }
          }
          transition={{ duration: 0.8, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5"
        >
          <div className="rounded-2xl border border-white/10 bg-[#081124]/82 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.6)] backdrop-blur-xl sm:p-6">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">
              Soundtrack
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              {isDefaultAmbient
                ? 'Curated ambient atmosphere playing automatically.'
                : 'Background soundtrack curated for this portfolio.'}
            </p>

            {/* Inner dark audio player box matching the video's Spotify-style geometry */}
            <div className="mt-5 rounded-xl border border-white/10 bg-[#101828]/90 p-4">
              <div className="flex items-center gap-4">
                {/* Album cover square with subtle electric blue wave graphic */}
                <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[radial-gradient(circle_at_30%_25%,#2563eb_0%,#0c204d_55%,#020612_100%)] shadow-inner">
                  <Music2
                    className={`h-7 w-7 text-sky-200 transition-transform duration-500 ${
                      isPlaying ? 'scale-105' : 'opacity-80'
                    }`}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-base font-bold text-white">
                    {trackTitle}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-400">
                    {profile.full_name} · {isDefaultAmbient ? 'Built-in Ambient' : 'Owner MP3'}
                  </p>
                  <p className="mt-1.5 text-[11px] font-medium text-sky-300">
                    {isPlaying ? 'Now Playing' : 'Paused'}
                  </p>
                </div>

                {/* Iconic large circular white Play/Pause button matching the video */}
                <button
                  type="button"
                  onClick={togglePlayPause}
                  aria-label={isPlaying ? 'Pause background music' : 'Play background music'}
                  className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-[#050c1f] shadow-lg transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="h-4 w-4 translate-x-0.5 fill-current" />
                  )}
                </button>
              </div>

              {/* Progress bar for uploaded MP3 */}
              {!isDefaultAmbient && (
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
          </div>
        </motion.div>
      </div>
    </section>
  );
}
