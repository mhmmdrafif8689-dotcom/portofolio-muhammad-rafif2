import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Briefcase,
  Code2,
  Layers,
  Megaphone,
  Palette,
  Terminal,
} from 'lucide-react';
import {
  SKILL_CATEGORIES,
  type SkillCategory,
  type SkillItem,
} from '../types/portfolio';

interface ShowcaseSectionProps {
  skills: SkillItem[];
}

function categoryIcon(category: SkillCategory) {
  switch (category) {
    case 'Programming':
      return Terminal;
    case 'Web Development':
      return Code2;
    case 'Technology':
      return Layers;
    case 'Business':
      return Briefcase;
    case 'Content Creation':
      return Megaphone;
    case 'Creative Skills':
      return Palette;
    default:
      return Code2;
  }
}

export function ShowcaseSection({ skills }: ShowcaseSectionProps) {
  const [skillFilter, setSkillFilter] = useState<'All' | SkillCategory>('All');

  const filteredSkills =
    skillFilter === 'All' ? skills : skills.filter((s) => s.category === skillFilter);

  return (
    <section id="skills" className="relative scroll-mt-14 px-5 py-20 sm:px-8 md:scroll-mt-24 md:py-28">
      <div className="mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 26, filter: 'blur(8px)' }}
          whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center text-center"
        >
          <h2 className="font-display text-[clamp(2.25rem,5vw,3.5rem)] font-bold tracking-tight text-white">
            Skills & Interests
          </h2>
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            whileInView={{ scaleX: 1, opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 1.1, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="mt-3 h-[2px] w-20 rounded-full bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_16px_rgba(56,189,248,0.85)]"
            aria-hidden="true"
          />
          <p className="mx-auto mt-3 max-w-xl text-center text-sm text-slate-400">
            Areas of study, technology, business, and digital creativity.
          </p>
        </motion.div>

        {/* Interactive category filter row */}
        <div className="mt-8 flex items-center justify-start gap-2 overflow-x-auto pb-2 sm:justify-center [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {(['All', ...SKILL_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSkillFilter(cat)}
              className={`min-h-[40px] cursor-pointer rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                skillFilter === cat
                  ? 'bg-[#1d63ff] text-white shadow-[0_8px_22px_-6px_rgba(29,99,255,0.65)]'
                  : 'border border-white/10 bg-[#071126]/80 text-slate-300 hover:border-sky-400/35 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Sleek centered glass cards */}
        {filteredSkills.length > 0 ? (
          <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {filteredSkills.map((skill, idx) => {
              const Icon = categoryIcon(skill.category);
              const hasLevel = typeof skill.level === 'number' && Number.isFinite(skill.level);
              const clamped = hasLevel ? Math.max(0, Math.min(100, skill.level!)) : 0;

              return (
                <motion.div
                  key={skill.id}
                  initial={{ opacity: 0, y: 20, scale: 0.94 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{
                    duration: 0.9,
                    delay: Math.min(idx * 0.09, 0.55),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="flex flex-col items-center justify-between rounded-2xl border border-white/10 bg-[#071126]/85 p-5 text-center backdrop-blur-xl transition-all hover:-translate-y-1 hover:border-sky-400/45 hover:shadow-[0_14px_34px_-14px_rgba(37,99,235,0.55)]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-sky-400/20 bg-[#0e1f45] text-sky-300">
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="mt-4 w-full">
                    <p className="font-display text-sm font-bold leading-snug text-white">
                      {skill.name}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">{skill.category}</p>
                  </div>

                  {hasLevel && (
                    <div className="mt-4 w-full">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          whileInView={{ scaleX: clamped / 100 }}
                          viewport={{ once: true, amount: 0.2 }}
                          transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
                          style={{ transformOrigin: 'left center' }}
                          className="h-full w-full rounded-full bg-gradient-to-r from-[#1d63ff] to-[#38bdf8]"
                        />
                      </div>
                      <p className="mt-1.5 font-mono text-[10px] text-slate-400 tabular-nums">
                        {clamped}%
                      </p>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="mt-7 rounded-2xl border border-white/10 bg-[#071126]/82 px-6 py-14 text-center backdrop-blur-xl">
            <p className="text-sm text-slate-400">No items in this category yet.</p>
          </div>
        )}
      </div>
    </section>
  );
}
