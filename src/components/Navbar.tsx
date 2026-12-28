import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Code2, Home, Mail, User } from 'lucide-react';

interface NavbarProps {
  brandName: string;
}

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'about', label: 'About', icon: User },
  { id: 'skills', label: 'Skills', icon: Code2 },
  { id: 'contact', label: 'Contact', icon: Mail },
] as const;

/** Cute minimal white peeking mascot resting on the top floating capsule (matching 00:06–00:45 of video). */
function PeekingMascot() {
  return (
    <motion.svg
      viewBox="0 0 44 36"
      className="pointer-events-none absolute -top-[21px] left-14 h-9 w-11 drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
      aria-hidden="true"
      animate={{ y: [0, -2, 0] }}
      transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
    >
      {/* Cute little round white ghost/character peeking over the pill edge */}
      <circle cx="22" cy="18" r="13.5" fill="#f8fafc" />
      <circle cx="17.2" cy="16.5" r="2.1" fill="#0f172a" />
      <circle cx="26.8" cy="16.5" r="2.1" fill="#0f172a" />
      {/* Tiny bright eye glints */}
      <circle cx="16.6" cy="15.8" r="0.65" fill="#ffffff" />
      <circle cx="26.2" cy="15.8" r="0.65" fill="#ffffff" />
      {/* Soft tiny hands gripping the pill border */}
      <ellipse cx="11.5" cy="27.5" rx="3.4" ry="2.2" fill="#e2e8f0" />
      <ellipse cx="32.5" cy="27.5" rx="3.4" ry="2.2" fill="#e2e8f0" />
    </motion.svg>
  );
}

export function Navbar({ brandName }: NavbarProps) {
  const [activeId, setActiveId] = useState<string>('home');

  useEffect(() => {
    const onScroll = () => {
      const scrollPos = window.scrollY + window.innerHeight * 0.32;
      let current = 'home';
      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (el && el.offsetTop <= scrollPos) {
          current = item.id;
        }
      }
      setActiveId(current);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <>
      {/* Desktop: Centered floating dark-glass pill capsule with cute peeking mascot */}
      <header className="pointer-events-none fixed left-0 right-0 top-7 z-40 hidden justify-center px-4 md:flex">
        <nav
          aria-label="Primary Navigation"
          className="pointer-events-auto relative flex items-center gap-1 rounded-full border border-white/12 bg-[#0b1630]/86 px-3.5 py-2 shadow-[0_14px_42px_rgba(0,0,0,0.6)] backdrop-blur-xl"
        >
          <PeekingMascot />

          {NAV_ITEMS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollTo(item.id)}
                className={`cursor-pointer rounded-full px-5 py-1.5 text-sm font-medium transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  isActive
                    ? 'bg-white/10 text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Mobile Top Bar (compact 48px, portfolio brand only) */}
      <header className="fixed left-0 right-0 top-0 z-40 flex h-12 items-center justify-center border-b border-white/10 bg-[#020612]/80 px-4 backdrop-blur-xl md:hidden">
        <button
          type="button"
          onClick={() => scrollTo('home')}
          className="cursor-pointer truncate font-display text-sm font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          {brandName}
        </button>
      </header>

      {/* Mobile Bottom Floating Pill Nav (Android thumb zone) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom,0px))] left-3 right-3 z-40 rounded-2xl border border-white/12 bg-[#0a142c]/92 shadow-[0_12px_36px_rgba(0,0,0,0.65)] backdrop-blur-xl md:hidden"
      >
        <div className="grid h-14 grid-cols-4 items-center px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollTo(item.id)}
                className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                  isActive ? 'text-sky-300' : 'text-slate-400 active:text-slate-200'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.2 : 1.75} />
                <span className="text-[10px] font-medium leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
