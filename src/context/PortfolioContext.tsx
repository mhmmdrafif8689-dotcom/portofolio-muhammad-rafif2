import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { DEFAULT_PORTFOLIO_DATA } from '../lib/defaultData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { generateId } from '../lib/urlSafety';
import type {
  CertificateItem,
  ContactMessageItem,
  EducationItem,
  PortfolioData,
  ProfileSettings,
  ProjectItem,
  SkillItem,
  SocialLinkItem,
} from '../types/portfolio';

const LOCAL_DATA_KEY = 'muhammad-rafif-portfolio-draft-v1';
const LOCAL_MESSAGES_KEY = 'muhammad-rafif-portfolio-messages-v1';

interface PortfolioContextValue {
  data: PortfolioData;
  messages: ContactMessageItem[];
  loading: boolean;
  error: string | null;
  isSupabaseReady: boolean;
  session: Session | null;
  user: User | null;
  localDraftUnlocked: boolean;
  refreshData: () => Promise<void>;
  refreshMessages: () => Promise<void>;
  signInWithSupabase: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  unlockLocalDraft: () => void;
  lockLocalDraft: () => void;
  saveProfile: (next: ProfileSettings) => Promise<void>;
  saveEducation: (item: Omit<EducationItem, 'id'> & { id?: string }) => Promise<void>;
  deleteEducation: (id: string) => Promise<void>;
  saveSkill: (item: Omit<SkillItem, 'id'> & { id?: string }) => Promise<void>;
  deleteSkill: (id: string) => Promise<void>;
  saveProject: (item: Omit<ProjectItem, 'id'> & { id?: string }) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  saveCertificate: (item: Omit<CertificateItem, 'id'> & { id?: string }) => Promise<void>;
  deleteCertificate: (id: string) => Promise<void>;
  saveSocialLink: (item: Omit<SocialLinkItem, 'id'> & { id?: string }) => Promise<void>;
  deleteSocialLink: (id: string) => Promise<void>;
  submitContactMessage: (payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }) => Promise<{ mode: 'supabase' | 'local' }>;
  markMessageRead: (id: string, isRead: boolean) => Promise<void>;
  deleteMessage: (id: string) => Promise<void>;
  resetLocalDraft: () => void;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

function loadLocalData(): PortfolioData {
  try {
    const raw = window.localStorage.getItem(LOCAL_DATA_KEY);
    if (!raw) return DEFAULT_PORTFOLIO_DATA;
    const parsed = JSON.parse(raw) as Partial<PortfolioData>;
    return {
      profile: {
        ...DEFAULT_PORTFOLIO_DATA.profile,
        ...(parsed.profile ?? {}),
        // blob: URLs don't survive page reloads
        music_url: parsed.profile?.music_url?.startsWith('blob:')
          ? null
          : (parsed.profile?.music_url ?? null),
      },
      educations: Array.isArray(parsed.educations)
        ? parsed.educations
        : DEFAULT_PORTFOLIO_DATA.educations,
      skills: Array.isArray(parsed.skills) ? parsed.skills : DEFAULT_PORTFOLIO_DATA.skills,
      projects: Array.isArray(parsed.projects) ? parsed.projects : DEFAULT_PORTFOLIO_DATA.projects,
      certificates: Array.isArray(parsed.certificates)
        ? parsed.certificates
        : DEFAULT_PORTFOLIO_DATA.certificates,
      socialLinks: Array.isArray(parsed.socialLinks)
        ? parsed.socialLinks
        : DEFAULT_PORTFOLIO_DATA.socialLinks,
    };
  } catch {
    return DEFAULT_PORTFOLIO_DATA;
  }
}

function persistLocalData(next: PortfolioData) {
  try {
    const serializable: PortfolioData = {
      ...next,
      profile: {
        ...next.profile,
        music_url: next.profile.music_url?.startsWith('blob:') ? null : next.profile.music_url,
      },
    };
    window.localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(serializable));
  } catch {
    // Ignore storage quota issues when user uploads very large images in local preview
  }
}

function loadLocalMessages(): ContactMessageItem[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_MESSAGES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ContactMessageItem[]) : [];
  } catch {
    return [];
  }
}

function persistLocalMessages(items: ContactMessageItem[]) {
  try {
    window.localStorage.setItem(LOCAL_MESSAGES_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PortfolioData>(() =>
    isSupabaseConfigured ? DEFAULT_PORTFOLIO_DATA : loadLocalData()
  );
  const [messages, setMessages] = useState<ContactMessageItem[]>(() =>
    isSupabaseConfigured ? [] : loadLocalMessages()
  );
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  // Only usable when Supabase is NOT configured yet (browser-only draft preview)
  const [localDraftUnlocked, setLocalDraftUnlocked] = useState<boolean>(false);

  const user = session?.user ?? null;

  // Keep page title and meta description synced with profile settings
  useEffect(() => {
    if (data.profile.site_title) {
      document.title = data.profile.site_title;
    }
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta && data.profile.site_description) {
      descMeta.setAttribute('content', data.profile.site_description);
    }
  }, [data.profile.site_title, data.profile.site_description]);

  const refreshData = useCallback(async () => {
    if (!supabase) {
      setData(loadLocalData());
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [profileRes, eduRes, skillRes, projRes, certRes, socialRes] = await Promise.all([
        supabase.from('profile_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('educations').select('*').order('sort_order', { ascending: true }),
        supabase.from('skills').select('*').order('sort_order', { ascending: true }),
        supabase.from('projects').select('*').order('sort_order', { ascending: true }),
        supabase.from('certificates').select('*').order('sort_order', { ascending: true }),
        supabase.from('social_links').select('*').order('sort_order', { ascending: true }),
      ]);

      const firstErr =
        profileRes.error ||
        eduRes.error ||
        skillRes.error ||
        projRes.error ||
        certRes.error ||
        socialRes.error;
      if (firstErr) {
        throw new Error(firstErr.message);
      }

      setData({
        profile: profileRes.data
          ? { ...DEFAULT_PORTFOLIO_DATA.profile, ...(profileRes.data as ProfileSettings) }
          : DEFAULT_PORTFOLIO_DATA.profile,
        educations: (eduRes.data as EducationItem[] | null)?.length
          ? (eduRes.data as EducationItem[])
          : DEFAULT_PORTFOLIO_DATA.educations,
        skills: (skillRes.data as SkillItem[] | null) ?? [],
        projects: (projRes.data as ProjectItem[] | null) ?? [],
        certificates: (certRes.data as CertificateItem[] | null) ?? [],
        socialLinks: (socialRes.data as SocialLinkItem[] | null)?.length
          ? (socialRes.data as SocialLinkItem[])
          : DEFAULT_PORTFOLIO_DATA.socialLinks,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load portfolio data from Supabase.');
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshMessages = useCallback(async () => {
    if (!supabase) {
      setMessages(loadLocalMessages());
      return;
    }
    if (!session) {
      setMessages([]);
      return;
    }
    const { data: rows, error: msgError } = await supabase
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false });
    if (msgError) {
      throw new Error(msgError.message);
    }
    setMessages((rows as ContactMessageItem[] | null) ?? []);
  }, [session]);

  // Initial load + Supabase Auth listener
  useEffect(() => {
    refreshData();

    if (!supabase) return;

    supabase.auth.getSession().then(({ data: sessionData }) => {
      setSession(sessionData.session ?? null);
    });

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      authSub.subscription.unsubscribe();
    };
  }, [refreshData]);

  useEffect(() => {
    if (supabase && session) {
      refreshMessages().catch(() => {
        // Admin message errors surface inside the admin Inbox tab
      });
    }
  }, [session, refreshMessages]);

  const signInWithSupabase = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      return { error: 'Supabase environment variables are not configured yet.' };
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (signInError) {
      return { error: signInError.message };
    }
    return { error: null };
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setMessages([]);
    setLocalDraftUnlocked(false);
  }, []);

  const unlockLocalDraft = useCallback(() => {
    if (!isSupabaseConfigured) {
      setLocalDraftUnlocked(true);
    }
  }, []);

  const lockLocalDraft = useCallback(() => {
    setLocalDraftUnlocked(false);
  }, []);

  const updateLocal = useCallback((updater: (prev: PortfolioData) => PortfolioData) => {
    setData((prev) => {
      const next = updater(prev);
      persistLocalData(next);
      return next;
    });
  }, []);

  const saveProfile = useCallback(
    async (next: ProfileSettings) => {
      if (supabase) {
        const { error: upsertErr } = await supabase
          .from('profile_settings')
          .upsert({ ...next, id: 1, updated_at: new Date().toISOString() });
        if (upsertErr) throw new Error(upsertErr.message);
        setData((prev) => ({ ...prev, profile: next }));
        return;
      }
      updateLocal((prev) => ({ ...prev, profile: next }));
    },
    [updateLocal]
  );

  const saveEducation = useCallback(
    async (item: Omit<EducationItem, 'id'> & { id?: string }) => {
      const id = item.id || generateId();
      if (supabase) {
        const { data: saved, error: err } = await supabase
          .from('educations')
          .upsert({
            ...(item.id && !item.id.startsWith('edu-') ? { id: item.id } : {}),
            institution: item.institution,
            program: item.program,
            period: item.period,
            description: item.description,
            sort_order: item.sort_order,
          })
          .select()
          .single();
        if (err) throw new Error(err.message);
        setData((prev) => {
          const exists = prev.educations.some((e) => e.id === item.id || e.id === saved.id);
          const list = exists
            ? prev.educations.map((e) => (e.id === item.id || e.id === saved.id ? (saved as EducationItem) : e))
            : [...prev.educations, saved as EducationItem];
          return { ...prev, educations: list.sort((a, b) => a.sort_order - b.sort_order) };
        });
        return;
      }
      updateLocal((prev) => {
        const record: EducationItem = { ...item, id };
        const exists = prev.educations.some((e) => e.id === id);
        const list = exists
          ? prev.educations.map((e) => (e.id === id ? record : e))
          : [...prev.educations, record];
        return { ...prev, educations: list.sort((a, b) => a.sort_order - b.sort_order) };
      });
    },
    [updateLocal]
  );

  const deleteEducation = useCallback(
    async (id: string) => {
      if (supabase) {
        const { error: err } = await supabase.from('educations').delete().eq('id', id);
        if (err) throw new Error(err.message);
        setData((prev) => ({
          ...prev,
          educations: prev.educations.filter((e) => e.id !== id),
        }));
        return;
      }
      updateLocal((prev) => ({
        ...prev,
        educations: prev.educations.filter((e) => e.id !== id),
      }));
    },
    [updateLocal]
  );

  const saveSkill = useCallback(
    async (item: Omit<SkillItem, 'id'> & { id?: string }) => {
      const id = item.id || generateId();
      if (supabase) {
        const { data: saved, error: err } = await supabase
          .from('skills')
          .upsert({
            ...(item.id && !item.id.startsWith('skill-') ? { id: item.id } : {}),
            name: item.name,
            category: item.category,
            level: item.level,
            sort_order: item.sort_order,
          })
          .select()
          .single();
        if (err) throw new Error(err.message);
        setData((prev) => {
          const exists = prev.skills.some((s) => s.id === item.id || s.id === saved.id);
          const list = exists
            ? prev.skills.map((s) => (s.id === item.id || s.id === saved.id ? (saved as SkillItem) : s))
            : [...prev.skills, saved as SkillItem];
          return { ...prev, skills: list.sort((a, b) => a.sort_order - b.sort_order) };
        });
        return;
      }
      updateLocal((prev) => {
        const record: SkillItem = { ...item, id };
        const exists = prev.skills.some((s) => s.id === id);
        const list = exists
          ? prev.skills.map((s) => (s.id === id ? record : s))
          : [...prev.skills, record];
        return { ...prev, skills: list.sort((a, b) => a.sort_order - b.sort_order) };
      });
    },
    [updateLocal]
  );

  const deleteSkill = useCallback(
    async (id: string) => {
      if (supabase) {
        const { error: err } = await supabase.from('skills').delete().eq('id', id);
        if (err) throw new Error(err.message);
        setData((prev) => ({ ...prev, skills: prev.skills.filter((s) => s.id !== id) }));
        return;
      }
      updateLocal((prev) => ({ ...prev, skills: prev.skills.filter((s) => s.id !== id) }));
    },
    [updateLocal]
  );

  const saveProject = useCallback(
    async (item: Omit<ProjectItem, 'id'> & { id?: string }) => {
      const id = item.id || generateId();
      if (supabase) {
        const { data: saved, error: err } = await supabase
          .from('projects')
          .upsert({
            ...(item.id ? { id: item.id } : {}),
            title: item.title,
            description: item.description,
            category: item.category,
            technologies: item.technologies,
            image_url: item.image_url,
            demo_url: item.demo_url,
            github_url: item.github_url,
            sort_order: item.sort_order,
          })
          .select()
          .single();
        if (err) throw new Error(err.message);
        setData((prev) => {
          const exists = prev.projects.some((p) => p.id === saved.id);
          const list = exists
            ? prev.projects.map((p) => (p.id === saved.id ? (saved as ProjectItem) : p))
            : [...prev.projects, saved as ProjectItem];
          return { ...prev, projects: list.sort((a, b) => a.sort_order - b.sort_order) };
        });
        return;
      }
      updateLocal((prev) => {
        const record: ProjectItem = { ...item, id };
        const exists = prev.projects.some((p) => p.id === id);
        const list = exists
          ? prev.projects.map((p) => (p.id === id ? record : p))
          : [...prev.projects, record];
        return { ...prev, projects: list.sort((a, b) => a.sort_order - b.sort_order) };
      });
    },
    [updateLocal]
  );

  const deleteProject = useCallback(
    async (id: string) => {
      if (supabase) {
        const { error: err } = await supabase.from('projects').delete().eq('id', id);
        if (err) throw new Error(err.message);
        setData((prev) => ({ ...prev, projects: prev.projects.filter((p) => p.id !== id) }));
        return;
      }
      updateLocal((prev) => ({ ...prev, projects: prev.projects.filter((p) => p.id !== id) }));
    },
    [updateLocal]
  );

  const saveCertificate = useCallback(
    async (item: Omit<CertificateItem, 'id'> & { id?: string }) => {
      const id = item.id || generateId();
      if (supabase) {
        const { data: saved, error: err } = await supabase
          .from('certificates')
          .upsert({
            ...(item.id ? { id: item.id } : {}),
            title: item.title,
            issuer: item.issuer,
            issue_date: item.issue_date,
            description: item.description,
            file_url: item.file_url,
            file_type: item.file_type,
            sort_order: item.sort_order,
          })
          .select()
          .single();
        if (err) throw new Error(err.message);
        setData((prev) => {
          const exists = prev.certificates.some((c) => c.id === saved.id);
          const list = exists
            ? prev.certificates.map((c) => (c.id === saved.id ? (saved as CertificateItem) : c))
            : [...prev.certificates, saved as CertificateItem];
          return { ...prev, certificates: list.sort((a, b) => a.sort_order - b.sort_order) };
        });
        return;
      }
      updateLocal((prev) => {
        const record: CertificateItem = { ...item, id };
        const exists = prev.certificates.some((c) => c.id === id);
        const list = exists
          ? prev.certificates.map((c) => (c.id === id ? record : c))
          : [...prev.certificates, record];
        return { ...prev, certificates: list.sort((a, b) => a.sort_order - b.sort_order) };
      });
    },
    [updateLocal]
  );

  const deleteCertificate = useCallback(
    async (id: string) => {
      if (supabase) {
        const { error: err } = await supabase.from('certificates').delete().eq('id', id);
        if (err) throw new Error(err.message);
        setData((prev) => ({
          ...prev,
          certificates: prev.certificates.filter((c) => c.id !== id),
        }));
        return;
      }
      updateLocal((prev) => ({
        ...prev,
        certificates: prev.certificates.filter((c) => c.id !== id),
      }));
    },
    [updateLocal]
  );

  const saveSocialLink = useCallback(
    async (item: Omit<SocialLinkItem, 'id'> & { id?: string }) => {
      const id = item.id || generateId();
      if (supabase) {
        const { data: saved, error: err } = await supabase
          .from('social_links')
          .upsert({
            ...(item.id && !item.id.startsWith('soc-') ? { id: item.id } : {}),
            platform: item.platform,
            label: item.label,
            url: item.url,
            sort_order: item.sort_order,
          })
          .select()
          .single();
        if (err) throw new Error(err.message);
        setData((prev) => {
          const exists = prev.socialLinks.some((s) => s.id === item.id || s.id === saved.id);
          const list = exists
            ? prev.socialLinks.map((s) =>
                s.id === item.id || s.id === saved.id ? (saved as SocialLinkItem) : s
              )
            : [...prev.socialLinks, saved as SocialLinkItem];
          return { ...prev, socialLinks: list.sort((a, b) => a.sort_order - b.sort_order) };
        });
        return;
      }
      updateLocal((prev) => {
        const record: SocialLinkItem = { ...item, id };
        const exists = prev.socialLinks.some((s) => s.id === id);
        const list = exists
          ? prev.socialLinks.map((s) => (s.id === id ? record : s))
          : [...prev.socialLinks, record];
        return { ...prev, socialLinks: list.sort((a, b) => a.sort_order - b.sort_order) };
      });
    },
    [updateLocal]
  );

  const deleteSocialLink = useCallback(
    async (id: string) => {
      if (supabase) {
        const { error: err } = await supabase.from('social_links').delete().eq('id', id);
        if (err) throw new Error(err.message);
        setData((prev) => ({
          ...prev,
          socialLinks: prev.socialLinks.filter((s) => s.id !== id),
        }));
        return;
      }
      updateLocal((prev) => ({
        ...prev,
        socialLinks: prev.socialLinks.filter((s) => s.id !== id),
      }));
    },
    [updateLocal]
  );

  const submitContactMessage = useCallback(
    async (payload: { name: string; email: string; subject: string; message: string }) => {
      const clean = {
        name: payload.name.trim(),
        email: payload.email.trim(),
        subject: payload.subject.trim(),
        message: payload.message.trim(),
      };
      if (supabase) {
        const { error: err } = await supabase.from('contact_messages').insert(clean);
        if (err) throw new Error(err.message);
        return { mode: 'supabase' as const };
      }
      const nextMsg: ContactMessageItem = {
        id: generateId(),
        ...clean,
        is_read: false,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => {
        const next = [nextMsg, ...prev];
        persistLocalMessages(next);
        return next;
      });
      return { mode: 'local' as const };
    },
    []
  );

  const markMessageRead = useCallback(async (id: string, isRead: boolean) => {
    if (supabase) {
      const { error: err } = await supabase
        .from('contact_messages')
        .update({ is_read: isRead })
        .eq('id', id);
      if (err) throw new Error(err.message);
    }
    setMessages((prev) => {
      const next = prev.map((m) => (m.id === id ? { ...m, is_read: isRead } : m));
      if (!supabase) persistLocalMessages(next);
      return next;
    });
  }, []);

  const deleteMessage = useCallback(async (id: string) => {
    if (supabase) {
      const { error: err } = await supabase.from('contact_messages').delete().eq('id', id);
      if (err) throw new Error(err.message);
    }
    setMessages((prev) => {
      const next = prev.filter((m) => m.id !== id);
      if (!supabase) persistLocalMessages(next);
      return next;
    });
  }, []);

  const resetLocalDraft = useCallback(() => {
    if (!supabase) {
      window.localStorage.removeItem(LOCAL_DATA_KEY);
      setData(DEFAULT_PORTFOLIO_DATA);
    }
  }, []);

  const value = useMemo<PortfolioContextValue>(
    () => ({
      data,
      messages,
      loading,
      error,
      isSupabaseReady: isSupabaseConfigured,
      session,
      user,
      localDraftUnlocked,
      refreshData,
      refreshMessages,
      signInWithSupabase,
      signOut,
      unlockLocalDraft,
      lockLocalDraft,
      saveProfile,
      saveEducation,
      deleteEducation,
      saveSkill,
      deleteSkill,
      saveProject,
      deleteProject,
      saveCertificate,
      deleteCertificate,
      saveSocialLink,
      deleteSocialLink,
      submitContactMessage,
      markMessageRead,
      deleteMessage,
      resetLocalDraft,
    }),
    [
      data,
      messages,
      loading,
      error,
      session,
      user,
      localDraftUnlocked,
      refreshData,
      refreshMessages,
      signInWithSupabase,
      signOut,
      unlockLocalDraft,
      lockLocalDraft,
      saveProfile,
      saveEducation,
      deleteEducation,
      saveSkill,
      deleteSkill,
      saveProject,
      deleteProject,
      saveCertificate,
      deleteCertificate,
      saveSocialLink,
      deleteSocialLink,
      submitContactMessage,
      markMessageRead,
      deleteMessage,
      resetLocalDraft,
    ]
  );

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
}

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolio must be used inside PortfolioProvider');
  }
  return ctx;
}
