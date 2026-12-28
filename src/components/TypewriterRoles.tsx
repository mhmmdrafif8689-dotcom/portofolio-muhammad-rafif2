import { useEffect, useMemo, useState } from 'react';

interface TypewriterRolesProps {
  tagline: string;
  active?: boolean;
}

const DEFAULT_ROLES = [
  'Computer Science Student',
  'IT & Technology Enthusiast',
  'Programmer & Developer',
  'Content Creator',
  'Business & Entrepreneurship',
];

export function TypewriterRoles({ tagline, active = true }: TypewriterRolesProps) {
  const roles = useMemo(() => {
    const parsed = tagline
      .split('|')
      .map((item) => item.trim())
      .filter(Boolean);
    return parsed.length >= 2 ? parsed : DEFAULT_ROLES;
  }, [tagline]);

  const [roleIndex, setRoleIndex] = useState(0);
  const [displayed, setDisplayed] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setRoleIndex(0);
    setDisplayed('');
    setIsDeleting(false);
  }, [roles]);

  useEffect(() => {
    if (!active || roles.length === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplayed(roles[0]);
      return;
    }

    const currentRole = roles[roleIndex % roles.length];
    let delay = isDeleting ? 34 : 62;

    if (!isDeleting && displayed === currentRole) {
      delay = 1900;
    } else if (isDeleting && displayed === '') {
      delay = 340;
    }

    const timer = window.setTimeout(() => {
      if (!isDeleting) {
        if (displayed.length < currentRole.length) {
          setDisplayed(currentRole.slice(0, displayed.length + 1));
        } else {
          setIsDeleting(true);
        }
      } else if (displayed.length > 0) {
        setDisplayed(currentRole.slice(0, displayed.length - 1));
      } else {
        setIsDeleting(false);
        setRoleIndex((prev) => (prev + 1) % roles.length);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [active, displayed, isDeleting, roleIndex, roles]);

  return (
    <div className="mt-5 flex min-h-[2rem] items-center gap-1.5 font-display text-lg font-semibold text-white sm:text-xl">
      <span className="bg-gradient-to-r from-white via-sky-100 to-sky-300 bg-clip-text text-transparent">
        {displayed || '\u00A0'}
      </span>
      <span
        aria-hidden="true"
        className="typewriter-caret inline-block h-[1.15em] w-[2.5px] rounded-full bg-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.95)]"
      />
    </div>
  );
}
