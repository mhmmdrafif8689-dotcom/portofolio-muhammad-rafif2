import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Briefcase,
  ChevronRight,
  Code2,
  Compass,
  GraduationCap,
  Layers,
  Sparkles,
} from 'lucide-react';
import { sanitizeMediaUrl } from '../lib/urlSafety';
import type { EducationItem, ProfileSettings } from '../types/portfolio';
import { MorphPortraitStage } from './MorphPortraitStage';

// Muhammad Rafif's real uploaded transparent cutout PNGs (1817x2272 RGBA)
// Chest embroidery cleanly removed while preserving full alpha transparency
const DEFAULT_PORTRAIT_URL = '/assets/aistudio/rafif_portrait_clean.png';
const ARMOR_HERO_URL = '/assets/aistudio/a7a11b81-1323-4db0-85f2-90f68242ae9e-me_b_ad21bcbc.png';

interface AboutAndEducationProps {
  profile: ProfileSettings;
  educations: EducationItem[];
  skillCount: number;
}

const reveal = {
  initial: { opacity: 0, y: 26, filter: 'blur(6px)' },
  whileInView: { opacity: 1, y: 0, filter: 'blur(0px)' },
  viewport: { once: true, amount: 0.12 },
  transition: { duration: 1.15, ease: [0.22, 1, 0.36, 1] as const },
};

const FOCUS_ICONS = [Code2, Layers, Compass, Briefcase, Sparkles, GraduationCap, Code2];

export function AboutAndEducation({
  profile,
  educations,
  skillCount,
}: AboutAndEducationProps) {
  const uploadedAvatar = sanitizeMediaUrl(profile.profile_image_url);
  const basePortraitSrc = uploadedAvatar || DEFAULT_PORTRAIT_URL;

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section id="about" className="relative scroll-mt-14 px-5 py-20 sm:px-8 md:scroll-mt-24 md:py-28">
      <div className="mx-auto max-w-6xl">
        {/* Centered Title matching 00:10–00:12 of video */}
        <motion.div {...reveal} className="flex flex-col items-center text-center">
          <h2 className="font-display text-[clamp(2.25rem,5vw,3.5rem)] font-bold tracking-tight text-white">
            About Me
          </h2>
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            whileInView={{ scaleX: 1, opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 1.15, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="mt-3 h-[2px] w-20 rounded-full bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_16px_rgba(56,189,248,0.85)]"
            aria-hidden="true"
          />
        </motion.div>

        {/* Open 3-column About split directly over starry sky: Left Name+CTA | Center Morphing Cutout | Right Bio+CTA */}
        <div className="mt-8 grid items-center gap-10 lg:grid-cols-12 lg:gap-6">
          {/* Left slides in from left */}
          <motion.div
            initial={{ opacity: 0, x: -32, filter: 'blur(6px)' }}
            whileInView={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{ duration: 1.25, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-start text-left lg:col-span-4"
          >
            <p className="font-display text-3xl font-bold tracking-tight text-[#2563eb] sm:text-4xl">
              Hi, I'm
            </p>
            <h3 className="mt-1 font-display text-3xl font-bold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-[2.7rem]">
              {profile.full_name}
            </h3>
            <button
              type="button"
              onClick={() => scrollTo('contact')}
              className="btn-electric mt-7 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg px-6 text-sm font-semibold text-white whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <span>Contact Me</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </motion.div>

          {/* Center: True Transparent Cutout Organic Armor Transformation with dramatic scale reveal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.88, y: 28, filter: 'blur(8px)' }}
            whileInView={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{ duration: 1.38, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex flex-col items-center lg:col-span-4"
          >
            <div
              aria-hidden="true"
              className="animate-hero-aura pointer-events-none absolute -inset-x-4 bottom-8 top-6 -z-10 rounded-full bg-[radial-gradient(circle_at_50%_45%,rgba(37,99,235,0.34),rgba(56,189,248,0.12)_48%,transparent_72%)] blur-2xl"
            />
            {mounted && (
              <MorphPortraitStage
                baseSrc={basePortraitSrc}
                altSrc={ARMOR_HERO_URL}
                altText={`${profile.full_name} interactive cyber-suit transformation`}
              />
            )}
            <p className="mt-1 text-[11px] text-slate-400">
              Hover or touch to reveal armor
            </p>
          </motion.div>

          {/* Right slides in from right */}
          <motion.div
            initial={{ opacity: 0, x: 32, filter: 'blur(6px)' }}
            whileInView={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{ duration: 1.25, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-start text-left lg:col-span-4"
          >
            <p className="text-sm leading-[1.78] text-slate-300 sm:text-[15px] whitespace-pre-line">
              {profile.about_body}
            </p>
            <button
              type="button"
              onClick={() => scrollTo('skills')}
              className="mt-6 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-5 text-sm font-medium text-slate-100 transition-colors hover:border-sky-400/45 hover:bg-white/[0.08] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <ChevronRight className="h-4 w-4 text-sky-300" />
              <span>View Skills</span>
            </button>
          </motion.div>
        </div>

        {/* Exact 2-column Education & Core Focus panels matching 00:25–00:28 of video */}
        <motion.div
          {...reveal}
          id="education"
          className="mt-24 grid scroll-mt-14 gap-8 md:scroll-mt-24 lg:grid-cols-2"
        >
          {/* Left Column: Education */}
          <div>
            <h3 className="font-display text-xl font-bold tracking-tight text-white">Education</h3>
            <div className="mt-4 space-y-3">
              {educations.map((edu, idx) => (
                <motion.article
                  key={edu.id}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{ duration: 0.95, delay: idx * 0.15, ease: [0.22, 1, 0.36, 1] }}
                  className="flex items-start gap-4 rounded-xl border border-white/10 bg-[#071126]/82 p-4 backdrop-blur-md transition-colors hover:border-sky-400/35"
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-sky-400/20 bg-[#0c1d42] text-sky-300">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-display text-base font-bold text-white">
                      {edu.institution}
                    </h4>
                    <p className="mt-0.5 text-xs font-medium text-slate-300">{edu.program}</p>
                    {edu.period && (
                      <p className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                        {edu.period}
                      </p>
                    )}
                    {edu.description && (
                      <p className="mt-2 text-xs leading-relaxed text-slate-400">
                        {edu.description}
                      </p>
                    )}
                  </div>
                </motion.article>
              ))}
            </div>
          </div>

          {/* Right Column: Focus & Interests (no fabricated work experience) */}
          <div>
            <h3 className="font-display text-xl font-bold tracking-tight text-white">
              Focus & Interests
            </h3>
            <div className="mt-4 space-y-3">
              {profile.interests.slice(0, 4).map((interest, idx) => {
                const Icon = FOCUS_ICONS[idx % FOCUS_ICONS.length];
                return (
                  <motion.div
                    key={`${interest}-${idx}`}
                    initial={{ opacity: 0, x: 20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{ duration: 0.92, delay: idx * 0.14, ease: [0.22, 1, 0.36, 1] }}
                    className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#071126]/82 p-4 backdrop-blur-md transition-colors hover:border-sky-400/35"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-400/20 bg-[#0c1d42] text-sky-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-sm font-bold text-white sm:text-base">
                        {interest}
                      </p>
                      <p className="text-xs text-slate-400">Personal interest & learning track</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* 2-column summary cards (Interests & Skills — no duplicate Education card) */}
        <motion.div
          {...reveal}
          className="mt-10 grid gap-4 sm:grid-cols-2"
        >
          <StatCard
            icon={<Sparkles className="h-5 w-5 text-sky-300" />}
            value={String(profile.interests.length)}
            title="INTERESTS"
            subtitle="Personal focus areas"
            onClick={() => scrollTo('education')}
          />
          <StatCard
            icon={<Code2 className="h-5 w-5 text-sky-300" />}
            value={String(skillCount)}
            title="SKILLS"
            subtitle="Abilities & tools"
            onClick={() => scrollTo('skills')}
          />
        </motion.div>
      </div>
    </section>
  );
}

function StatCard({
  icon,
  value,
  title,
  subtitle,
  onClick,
}: {
  icon: React.ReactNode;
  value: string;
  title: string;
  subtitle: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex min-h-[144px] w-full cursor-pointer flex-col justify-between rounded-2xl border border-white/10 bg-[#071126]/82 p-5 text-left backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-400/40 hover:shadow-[0_14px_40px_-14px_rgba(37,99,235,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
    >
      <div className="flex w-full items-start justify-between">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-[#0e1e3f]">
          {icon}
        </div>
        <span className="font-display text-3xl font-bold tracking-tight text-white tabular-nums sm:text-4xl">
          {value}
        </span>
      </div>

      <div className="mt-5 flex w-full items-end justify-between gap-2">
        <div>
          <p className="font-display text-xs font-bold tracking-[0.14em] text-white">{title}</p>
          <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
        </div>
        <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-sky-300" />
      </div>
    </button>
  );
}
