import { useState, type FormEvent } from 'react';
import { ArrowLeft, Database, Lock, ShieldCheck } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { ADMIN_EMAIL_HINT } from '../../lib/supabase';

interface AdminAuthGateProps {
  onBackToSite: () => void;
}

export function AdminAuthGate({ onBackToSite }: AdminAuthGateProps) {
  const { isSupabaseReady, signInWithSupabase, unlockLocalDraft } = usePortfolio();

  const [email, setEmail] = useState(ADMIN_EMAIL_HINT);
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = await signInWithSupabase(email, password);
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
    }
  };

  return (
    <div className="relative z-10 flex min-h-screen items-center justify-center px-5 py-14">
      <div className="w-full max-w-md space-y-5">
        <button
          type="button"
          onClick={onBackToSite}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-xs font-medium text-slate-300 transition-colors hover:text-sky-300"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Portfolio</span>
        </button>

        <div className="glass-panel rounded-2xl p-6 sm:p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-sky-400/25 bg-blue-600/20 text-sky-300">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-5 font-display text-2xl font-bold text-white">Private Admin Access</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Restricted strictly to the portfolio owner (Muhammad Rafif). Public registration is
            disabled.
          </p>

          {isSupabaseReady ? (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-email" className="block text-xs font-medium text-slate-300">
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-sky-400/20 bg-[#03091a]/80 px-4 py-3 text-sm text-white focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-xs font-medium text-slate-300">
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your Supabase password"
                  className="mt-1.5 w-full rounded-xl border border-sky-400/20 bg-[#03091a]/80 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-electric inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white disabled:opacity-60"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              </button>
            </form>
          ) : (
            <div className="mt-6 space-y-5">
              <div className="rounded-xl border border-sky-400/25 bg-blue-950/35 p-4 text-xs leading-relaxed text-slate-300">
                <div className="flex items-center gap-2 font-semibold text-sky-200">
                  <Database className="h-4 w-4 shrink-0" />
                  <span>Supabase connection not configured yet</span>
                </div>
                <ol className="mt-3 list-decimal space-y-1.5 pl-4 text-slate-300">
                  <li>Create a Supabase project and open the SQL Editor.</li>
                  <li>Run the migration file in <code className="font-mono text-sky-300">supabase/schema.sql</code>.</li>
                  <li>Disable public signups in Auth settings and create your single admin user.</li>
                  <li>
                    Add <code className="font-mono text-sky-300">VITE_SUPABASE_URL</code> and{' '}
                    <code className="font-mono text-sky-300">VITE_SUPABASE_ANON_KEY</code> in
                    environment variables (never use a service_role key in the frontend).
                  </li>
                </ol>
              </div>

              <button
                type="button"
                onClick={unlockLocalDraft}
                className="btn-electric inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-xl px-5 text-sm font-semibold text-white"
              >
                Open Local Draft Preview
              </button>
              <p className="text-center text-[11px] text-slate-400">
                Draft preview saves changes in your browser only and turns off automatically once
                Supabase is connected.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
