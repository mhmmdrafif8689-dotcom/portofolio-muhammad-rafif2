import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Mail, MapPin, RotateCcw, Send } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { sanitizeExternalUrl } from '../lib/urlSafety';
import type { ProfileSettings, SocialLinkItem } from '../types/portfolio';
import { SocialIcon } from './SocialIcons';

interface ContactAndFooterProps {
  profile: ProfileSettings;
  socialLinks: SocialLinkItem[];
  onReplayIntro: () => void;
}

export function ContactAndFooter({
  profile,
  socialLinks,
  onReplayIntro,
}: ContactAndFooterProps) {
  const { submitContactMessage } = usePortfolio();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus(null);
    if (!name.trim() || !email.trim() || !message.trim()) {
      setStatus({ type: 'error', text: 'Please fill in your name, email, and message.' });
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitContactMessage({ name, email, subject, message });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      setStatus({
        type: 'success',
        text:
          result.mode === 'supabase'
            ? 'Your message has been sent and saved securely.'
            : 'Message saved in the local inbox preview. Connect Supabase to receive live messages online.',
      });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to send message right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section id="contact" className="relative scroll-mt-14 px-5 py-20 sm:px-8 md:scroll-mt-24 md:py-28">
        <div className="mx-auto max-w-6xl">
          {/* Centered Bold Heading matching 00:41 of video */}
          <motion.div
            initial={{ opacity: 0, y: 26, filter: 'blur(6px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{ duration: 1.12, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center text-center"
          >
            <h2 className="font-display text-[clamp(2.25rem,5vw,3.5rem)] font-bold tracking-tight text-white">
              Contact
            </h2>
            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              whileInView={{ scaleX: 1, opacity: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 1.1, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="mt-3 h-[2px] w-20 rounded-full bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_16px_rgba(56,189,248,0.85)]"
              aria-hidden="true"
            />
          </motion.div>

          {/* Exact 2-column Contact layout from 00:41–00:45 of video */}
          <div className="mt-10 grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left column: Contact Form card */}
            <motion.div
              initial={{ opacity: 0, x: -30, filter: 'blur(6px)' }}
              whileInView={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-2xl border border-white/10 bg-[#071126]/85 p-5 backdrop-blur-xl sm:p-7 lg:col-span-7"
            >
              <h3 className="font-display text-2xl font-bold text-[#2563eb]">Hubungi</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Ada yang ingin didiskusikan seputar teknologi, proyek, bisnis, atau kolaborasi?
                Kirim pesan langsung di bawah ini.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="relative">
                    <label htmlFor="contact-name" className="sr-only">
                      Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      maxLength={120}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your Name"
                      className="w-full rounded-xl border border-white/10 bg-[#0d1933]/85 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="sr-only">
                      Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      maxLength={180}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Your Email"
                      className="w-full rounded-xl border border-white/10 bg-[#0d1933]/85 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-subject" className="sr-only">
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    maxLength={180}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Subject"
                    className="w-full rounded-xl border border-white/10 bg-[#0d1933]/85 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
                  />
                </div>

                <div>
                  <label htmlFor="contact-message" className="sr-only">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={5}
                    maxLength={4000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write your message here..."
                    className="w-full resize-y rounded-xl border border-white/10 bg-[#0d1933]/85 px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
                  />
                </div>

                {status && (
                  <div
                    role="status"
                    className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-xs leading-relaxed ${
                      status.type === 'success'
                        ? 'border-sky-400/30 bg-sky-500/10 text-sky-200'
                        : 'border-rose-400/30 bg-rose-500/10 text-rose-200'
                    }`}
                  >
                    {status.type === 'success' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
                    <span>{status.text}</span>
                  </div>
                )}

                {/* Full-width vivid blue button matching the video's Kirim Pesan */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-electric inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold text-white disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                </button>
              </form>
            </motion.div>

            {/* Right column: Stacked FIND ME social row cards matching 00:43–00:45 of video */}
            <motion.div
              initial={{ opacity: 0, x: 30, filter: 'blur(6px)' }}
              whileInView={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{ duration: 1.15, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-5 lg:col-span-5"
            >
              <div className="rounded-2xl border border-white/10 bg-[#071126]/85 p-6 backdrop-blur-xl">
                <h3 className="font-display text-sm font-bold tracking-[0.14em] text-white">
                  FIND ME
                </h3>
                <div className="mt-4 space-y-2.5">
                  {socialLinks.map((social) => {
                    const href = sanitizeExternalUrl(social.url);
                    if (href) {
                      return (
                        <a
                          key={social.id}
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group flex min-h-[54px] items-center gap-3.5 rounded-xl border border-white/8 bg-[#0c1832]/85 px-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-sky-400/45 hover:bg-[#112247] hover:shadow-[0_10px_28px_-10px_rgba(37,99,235,0.55)]"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600/20 text-sky-300 transition-transform duration-300 group-hover:scale-110">
                            <SocialIcon platform={social.platform} className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-white">
                              Let's Connect on {social.platform}
                            </p>
                            <p className="truncate text-xs text-slate-400">
                              {social.label || social.platform}
                            </p>
                          </div>
                        </a>
                      );
                    }
                    return (
                      <div
                        key={social.id}
                        className="flex min-h-[54px] items-center gap-3.5 rounded-xl border border-white/8 bg-[#0c1832]/60 px-4"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/5 text-slate-400">
                          <SocialIcon platform={social.platform} className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-300">
                            {social.label || social.platform}
                          </p>
                          <p className="text-xs text-slate-500">Coming soon</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {(profile.location || profile.contact_email) && (
                <div className="rounded-2xl border border-white/10 bg-[#071126]/85 p-6 backdrop-blur-xl space-y-4">
                  {profile.location && (
                    <div className="flex items-start gap-3">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                      <div>
                        <p className="text-xs text-slate-400">Location</p>
                        <p className="text-sm font-medium text-white">{profile.location}</p>
                      </div>
                    </div>
                  )}
                  {profile.contact_email && (
                    <div className="flex items-start gap-3">
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                      <div className="min-w-0">
                        <p className="text-xs text-slate-400">Email</p>
                        <a
                          href={`mailto:${profile.contact_email}`}
                          className="block truncate text-sm font-medium text-sky-300 hover:text-sky-200"
                        >
                          {profile.contact_email}
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      <footer className="relative border-t border-white/10 px-5 pb-[calc(7.5rem+env(safe-area-inset-bottom,0px))] pt-8 sm:px-8 md:pb-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} {profile.footer_note || profile.full_name}
          </p>
          <div className="flex items-center gap-5 text-xs text-slate-400">
            <button
              type="button"
              onClick={onReplayIntro}
              className="inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-sky-300 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay Intro</span>
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
