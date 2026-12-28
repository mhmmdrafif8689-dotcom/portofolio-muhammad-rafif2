import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Award,
  Check,
  Eye,
  FolderKanban,
  GraduationCap,
  Inbox,
  LogOut,
  Music2,
  Pencil,
  Plus,
  Settings,
  Share2,
  Sliders,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { uploadPortfolioFile } from '../../lib/supabase';
import { formatShortDate, sanitizeMediaUrl } from '../../lib/urlSafety';
import {
  SKILL_CATEGORIES,
  type CertificateItem,
  type EducationItem,
  type ProfileSettings,
  type ProjectItem,
  type SkillCategory,
  type SkillItem,
  type SocialLinkItem,
} from '../../types/portfolio';

interface AdminDashboardProps {
  onPreviewSite: () => void;
}

type AdminTab =
  | 'profile'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certificates'
  | 'social'
  | 'music'
  | 'inbox'
  | 'settings';

const TABS: { id: AdminTab; label: string; icon: typeof User }[] = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'skills', label: 'Skills', icon: Sliders },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'certificates', label: 'Certificates', icon: Award },
  { id: 'social', label: 'Social Media', icon: Share2 },
  { id: 'music', label: 'Music', icon: Music2 },
  { id: 'inbox', label: 'Inbox', icon: Inbox },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AdminDashboard({ onPreviewSite }: AdminDashboardProps) {
  const {
    data,
    messages,
    isSupabaseReady,
    user,
    signOut,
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
    markMessageRead,
    deleteMessage,
    refreshMessages,
    resetLocalDraft,
  } = usePortfolio();

  const [tab, setTab] = useState<AdminTab>('profile');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [uploading, setUploading] = useState(false);

  const showOk = (text: string) => {
    setNotice({ type: 'ok', text });
    window.setTimeout(() => setNotice(null), 3500);
  };
  const showErr = (err: unknown) => {
    setNotice({
      type: 'err',
      text: err instanceof Error ? err.message : 'Operation failed.',
    });
  };

  // --- Profile & Settings Draft ---
  const [profileForm, setProfileForm] = useState<ProfileSettings>(data.profile);
  const [interestsText, setInterestsText] = useState(data.profile.interests.join('\n'));
  useEffect(() => {
    setProfileForm(data.profile);
    setInterestsText(data.profile.interests.join('\n'));
  }, [data.profile]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const interests = interestsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      await saveProfile({ ...profileForm, interests });
      showOk(isSupabaseReady ? 'Profile saved to Supabase.' : 'Profile saved to local draft.');
    } catch (err) {
      showErr(err);
    }
  };

  const handleUploadProfilePhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadPortfolioFile(file, 'profile');
      const next = { ...profileForm, profile_image_url: uploaded.url };
      setProfileForm(next);
      await saveProfile(next);
      showOk(
        uploaded.storedInCloud
          ? 'Profile photo uploaded and saved.'
          : 'Profile photo updated in local browser draft.'
      );
    } catch (err) {
      showErr(err);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  // --- Music Upload ---
  const handleUploadMusic = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadPortfolioFile(file, 'music');
      const titleFallback = file.name.replace(/\.mp3$/i, '');
      const next: ProfileSettings = {
        ...profileForm,
        music_url: uploaded.url,
        music_title: profileForm.music_title || titleFallback,
      };
      setProfileForm(next);
      await saveProfile(next);
      showOk(
        uploaded.storedInCloud
          ? 'Background MP3 uploaded to Supabase Storage.'
          : 'MP3 loaded for this browser session (connect Supabase Storage for permanent hosting).'
      );
    } catch (err) {
      showErr(err);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  // --- Education ---
  const [eduDraft, setEduDraft] = useState<Omit<EducationItem, 'id'> & { id?: string }>({
    institution: '',
    program: '',
    period: '',
    description: '',
    sort_order: data.educations.length,
  });

  const handleSaveEducation = async (e: FormEvent) => {
    e.preventDefault();
    if (!eduDraft.institution.trim() || !eduDraft.program.trim()) return;
    try {
      await saveEducation({
        ...eduDraft,
        institution: eduDraft.institution.trim(),
        program: eduDraft.program.trim(),
      });
      setEduDraft({
        institution: '',
        program: '',
        period: '',
        description: '',
        sort_order: data.educations.length + 1,
      });
      showOk('Education entry saved.');
    } catch (err) {
      showErr(err);
    }
  };

  // --- Skills ---
  const [skillDraft, setSkillDraft] = useState<{
    id?: string;
    name: string;
    category: SkillCategory;
    hasLevel: boolean;
    level: number;
    sort_order: number;
  }>({
    name: '',
    category: 'Programming',
    hasLevel: false,
    level: 50,
    sort_order: data.skills.length,
  });

  const handleSaveSkill = async (e: FormEvent) => {
    e.preventDefault();
    if (!skillDraft.name.trim()) return;
    try {
      await saveSkill({
        id: skillDraft.id,
        name: skillDraft.name.trim(),
        category: skillDraft.category,
        level: skillDraft.hasLevel ? skillDraft.level : null,
        sort_order: skillDraft.sort_order,
      });
      setSkillDraft({
        name: '',
        category: 'Programming',
        hasLevel: false,
        level: 50,
        sort_order: data.skills.length + 1,
      });
      showOk('Skill saved.');
    } catch (err) {
      showErr(err);
    }
  };

  // --- Projects ---
  const [projDraft, setProjDraft] = useState<{
    id?: string;
    title: string;
    description: string;
    category: string;
    technologiesText: string;
    image_url: string | null;
    demo_url: string;
    github_url: string;
    sort_order: number;
  }>({
    title: '',
    description: '',
    category: 'Software Development',
    technologiesText: '',
    image_url: null,
    demo_url: '',
    github_url: '',
    sort_order: data.projects.length,
  });

  const handleUploadProjectImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadPortfolioFile(file, 'projects');
      setProjDraft((prev) => ({ ...prev, image_url: uploaded.url }));
      showOk('Project image ready. Click Save Project to publish.');
    } catch (err) {
      showErr(err);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!projDraft.title.trim()) return;
    try {
      const technologies = projDraft.technologiesText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      await saveProject({
        id: projDraft.id,
        title: projDraft.title.trim(),
        description: projDraft.description.trim(),
        category: projDraft.category.trim() || 'Software Development',
        technologies,
        image_url: projDraft.image_url,
        demo_url: projDraft.demo_url.trim() || null,
        github_url: projDraft.github_url.trim() || null,
        sort_order: projDraft.sort_order,
      });
      setProjDraft({
        title: '',
        description: '',
        category: 'Software Development',
        technologiesText: '',
        image_url: null,
        demo_url: '',
        github_url: '',
        sort_order: data.projects.length + 1,
      });
      showOk('Project saved.');
    } catch (err) {
      showErr(err);
    }
  };

  // --- Certificates ---
  const [certDraft, setCertDraft] = useState<{
    id?: string;
    title: string;
    issuer: string;
    issue_date: string;
    description: string;
    file_url: string | null;
    file_type: 'image' | 'pdf';
    sort_order: number;
  }>({
    title: '',
    issuer: '',
    issue_date: '',
    description: '',
    file_url: null,
    file_type: 'image',
    sort_order: data.certificates.length,
  });

  const handleUploadCertFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadPortfolioFile(file, 'certificates');
      setCertDraft((prev) => ({
        ...prev,
        file_url: uploaded.url,
        file_type: uploaded.fileType === 'pdf' ? 'pdf' : 'image',
      }));
      showOk('Certificate file uploaded. Click Save Certificate to publish.');
    } catch (err) {
      showErr(err);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveCertificate = async (e: FormEvent) => {
    e.preventDefault();
    if (!certDraft.title.trim()) return;
    try {
      await saveCertificate({
        id: certDraft.id,
        title: certDraft.title.trim(),
        issuer: certDraft.issuer.trim(),
        issue_date: certDraft.issue_date.trim(),
        description: certDraft.description.trim(),
        file_url: certDraft.file_url,
        file_type: certDraft.file_type,
        sort_order: certDraft.sort_order,
      });
      setCertDraft({
        title: '',
        issuer: '',
        issue_date: '',
        description: '',
        file_url: null,
        file_type: 'image',
        sort_order: data.certificates.length + 1,
      });
      showOk('Certificate saved.');
    } catch (err) {
      showErr(err);
    }
  };

  // --- Social Links ---
  const [socialDraft, setSocialDraft] = useState<Omit<SocialLinkItem, 'id'> & { id?: string }>({
    platform: '',
    label: '',
    url: '',
    sort_order: data.socialLinks.length,
  });

  const handleSaveSocial = async (e: FormEvent) => {
    e.preventDefault();
    if (!socialDraft.platform.trim()) return;
    try {
      await saveSocialLink({
        ...socialDraft,
        platform: socialDraft.platform.trim(),
        label: socialDraft.label.trim() || socialDraft.platform.trim(),
        url: socialDraft.url.trim(),
      });
      setSocialDraft({
        platform: '',
        label: '',
        url: '',
        sort_order: data.socialLinks.length + 1,
      });
      showOk('Social media link saved.');
    } catch (err) {
      showErr(err);
    }
  };

  const unreadCount = messages.filter((m) => !m.is_read).length;

  return (
    <div className="relative z-10 min-h-screen px-4 pb-16 pt-5 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Admin Top Header */}
        <header className="glass-panel flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0">
            <h1 className="truncate font-display text-xl font-bold text-white">
              Admin Dashboard
            </h1>
            <p className="mt-0.5 text-xs text-slate-400">
              {isSupabaseReady
                ? `Connected to Supabase · ${user?.email ?? 'Owner'}`
                : 'Local Draft Preview (browser only — connect Supabase for live sync)'}
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onPreviewSite}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-sky-400/25 bg-blue-600/15 px-4 text-xs font-semibold text-sky-100 hover:border-sky-400/50 whitespace-nowrap"
            >
              <Eye className="h-4 w-4" />
              <span>Preview Website</span>
            </button>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-4 text-xs font-medium text-slate-200 hover:border-rose-400/40 hover:text-rose-200 whitespace-nowrap"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        </header>

        {/* Feedback Banner */}
        {notice && (
          <div
            role="status"
            className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
              notice.type === 'ok'
                ? 'border-sky-400/35 bg-sky-500/15 text-sky-100'
                : 'border-rose-400/35 bg-rose-500/15 text-rose-100'
            }`}
          >
            {notice.type === 'ok' && <Check className="h-4 w-4 shrink-0" />}
            <span>{notice.text}</span>
          </div>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Sidebar / Horizontal Mobile Tabs */}
          <nav
            aria-label="Admin sections"
            className="flex gap-1.5 overflow-x-auto pb-1 lg:col-span-3 lg:flex-col lg:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTab(t.id);
                    if (t.id === 'inbox') {
                      refreshMessages().catch(() => {});
                    }
                  }}
                  className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 lg:w-full lg:justify-between ${
                    active
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-700/30'
                      : 'border border-sky-400/12 bg-[#061028]/70 text-slate-300 hover:border-sky-400/35 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{t.label}</span>
                  </span>
                  {t.id === 'inbox' && unreadCount > 0 && (
                    <span className="font-mono text-[11px] opacity-90 tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Main Tab Editor */}
          <div className="glass-panel rounded-2xl p-5 sm:p-7 lg:col-span-9">
            {/* PROFILE TAB */}
            {tab === 'profile' && (
              <form onSubmit={handleSaveProfile} className="space-y-5">
                <h2 className="font-display text-lg font-bold text-white">Profile & Identity</h2>

                {/* Profile Photo Upload */}
                <div className="flex flex-col gap-4 rounded-xl border border-sky-400/15 bg-[#03091a]/60 p-4 sm:flex-row sm:items-center">
                  <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-sky-400/25 bg-[#081229]">
                    {sanitizeMediaUrl(profileForm.profile_image_url) ? (
                      <img
                        src={sanitizeMediaUrl(profileForm.profile_image_url)!}
                        alt="Profile preview"
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-slate-500">
                        No photo
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <p className="text-sm font-medium text-white">Profile Photo</p>
                    <p className="text-xs text-slate-400">JPG, PNG, or WebP (max 8 MB).</p>
                    <div className="flex flex-wrap gap-2">
                      <label className="btn-electric inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl px-4 text-xs font-semibold text-white">
                        <Upload className="h-3.5 w-3.5" />
                        <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          onChange={handleUploadProfilePhoto}
                          className="hidden"
                        />
                      </label>
                      {profileForm.profile_image_url && (
                        <button
                          type="button"
                          onClick={() =>
                            setProfileForm((p) => ({ ...p, profile_image_url: null }))
                          }
                          className="inline-flex min-h-[40px] cursor-pointer items-center rounded-xl border border-slate-700 px-3.5 text-xs text-slate-300 hover:border-rose-400/40 hover:text-rose-200"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Full Name"
                    value={profileForm.full_name}
                    onChange={(v) => setProfileForm({ ...profileForm, full_name: v })}
                  />
                  <Field
                    label="Hero Greeting"
                    value={profileForm.hero_greeting}
                    onChange={(v) => setProfileForm({ ...profileForm, hero_greeting: v })}
                  />
                </div>

                <Field
                  label="Hero Tagline"
                  value={profileForm.tagline}
                  onChange={(v) => setProfileForm({ ...profileForm, tagline: v })}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Location"
                    value={profileForm.location}
                    onChange={(v) => setProfileForm({ ...profileForm, location: v })}
                  />
                  <Field
                    label="Public Contact Email"
                    type="email"
                    value={profileForm.contact_email}
                    onChange={(v) => setProfileForm({ ...profileForm, contact_email: v })}
                  />
                </div>

                <Field
                  label="About Headline"
                  value={profileForm.about_headline}
                  onChange={(v) => setProfileForm({ ...profileForm, about_headline: v })}
                />

                <TextAreaField
                  label="About Me Description"
                  rows={5}
                  value={profileForm.about_body}
                  onChange={(v) => setProfileForm({ ...profileForm, about_body: v })}
                />

                <TextAreaField
                  label="Interests (one per line)"
                  rows={5}
                  value={interestsText}
                  onChange={setInterestsText}
                />

                <button
                  type="submit"
                  className="btn-electric inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl px-6 text-sm font-semibold text-white"
                >
                  Save Changes
                </button>
              </form>
            )}

            {/* EDUCATION TAB */}
            {tab === 'education' && (
              <div className="space-y-7">
                <form onSubmit={handleSaveEducation} className="space-y-4">
                  <h2 className="font-display text-lg font-bold text-white">
                    {eduDraft.id ? 'Edit Education' : 'Add Education'}
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Institution"
                      required
                      value={eduDraft.institution}
                      onChange={(v) => setEduDraft({ ...eduDraft, institution: v })}
                      placeholder="Universitas Negeri Medan"
                    />
                    <Field
                      label="Study Program / Degree"
                      required
                      value={eduDraft.program}
                      onChange={(v) => setEduDraft({ ...eduDraft, program: v })}
                      placeholder="Program Studi Ilmu Komputer"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Period (optional)"
                      value={eduDraft.period}
                      onChange={(v) => setEduDraft({ ...eduDraft, period: v })}
                      placeholder="e.g. 2024 - Present"
                    />
                    <Field
                      label="Sort Order"
                      type="number"
                      value={String(eduDraft.sort_order)}
                      onChange={(v) => setEduDraft({ ...eduDraft, sort_order: Number(v) || 0 })}
                    />
                  </div>
                  <TextAreaField
                    label="Description"
                    rows={3}
                    value={eduDraft.description}
                    onChange={(v) => setEduDraft({ ...eduDraft, description: v })}
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      className="btn-electric inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-5 text-xs font-semibold text-white"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{eduDraft.id ? 'Update Education' : 'Add Education'}</span>
                    </button>
                    {eduDraft.id && (
                      <button
                        type="button"
                        onClick={() =>
                          setEduDraft({
                            institution: '',
                            program: '',
                            period: '',
                            description: '',
                            sort_order: data.educations.length,
                          })
                        }
                        className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-slate-700 px-4 text-xs text-slate-300"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                <div className="divide-y divide-sky-400/10 border-t border-sky-400/12 pt-4">
                  {data.educations.map((edu) => (
                    <div key={edu.id} className="flex items-start justify-between gap-4 py-4">
                      <div>
                        <p className="font-semibold text-white">{edu.institution}</p>
                        <p className="text-xs text-sky-300">{edu.program}</p>
                        {edu.period && <p className="mt-1 font-mono text-xs text-slate-400">{edu.period}</p>}
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <IconAction
                          label="Edit"
                          onClick={() => setEduDraft(edu)}
                          icon={<Pencil className="h-3.5 w-3.5" />}
                        />
                        <IconAction
                          label="Delete"
                          danger
                          onClick={() => deleteEducation(edu.id).then(() => showOk('Education deleted.')).catch(showErr)}
                          icon={<Trash2 className="h-3.5 w-3.5" />}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SKILLS TAB */}
            {tab === 'skills' && (
              <div className="space-y-7">
                <form onSubmit={handleSaveSkill} className="space-y-4">
                  <h2 className="font-display text-lg font-bold text-white">
                    {skillDraft.id ? 'Edit Skill' : 'Add Skill'}
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Skill Name"
                      required
                      value={skillDraft.name}
                      onChange={(v) => setSkillDraft({ ...skillDraft, name: v })}
                      placeholder="e.g. Python, React, Video Editing"
                    />
                    <div>
                      <label className="block text-xs font-medium text-slate-300">Category</label>
                      <select
                        value={skillDraft.category}
                        onChange={(e) =>
                          setSkillDraft({ ...skillDraft, category: e.target.value as SkillCategory })
                        }
                        className="mt-1.5 w-full rounded-xl border border-sky-400/20 bg-[#03091a] px-4 py-3 text-sm text-white focus:border-sky-400 focus:outline-none"
                      >
                        {SKILL_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="rounded-xl border border-sky-400/15 bg-[#03091a]/60 p-4 space-y-3">
                    <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-200">
                      <input
                        type="checkbox"
                        checked={skillDraft.hasLevel}
                        onChange={(e) =>
                          setSkillDraft({ ...skillDraft, hasLevel: e.target.checked })
                        }
                        className="h-4 w-4 accent-sky-500"
                      />
                      <span>Set proficiency level (leave unchecked to display as unrated)</span>
                    </label>
                    {skillDraft.hasLevel && (
                      <div className="flex items-center gap-4">
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={skillDraft.level}
                          onChange={(e) =>
                            setSkillDraft({ ...skillDraft, level: Number(e.target.value) })
                          }
                          className="neon-slider flex-1"
                        />
                        <span className="w-12 text-right font-mono text-sm font-semibold text-sky-300 tabular-nums">
                          {skillDraft.level}%
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      className="btn-electric inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-5 text-xs font-semibold text-white"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{skillDraft.id ? 'Update Skill' : 'Add Skill'}</span>
                    </button>
                    {skillDraft.id && (
                      <button
                        type="button"
                        onClick={() =>
                          setSkillDraft({
                            name: '',
                            category: 'Programming',
                            hasLevel: false,
                            level: 50,
                            sort_order: data.skills.length,
                          })
                        }
                        className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-slate-700 px-4 text-xs text-slate-300"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                <div className="divide-y divide-sky-400/10 border-t border-sky-400/12 pt-4">
                  {data.skills.map((s: SkillItem) => (
                    <div key={s.id} className="flex items-center justify-between gap-4 py-3.5">
                      <div>
                        <p className="text-sm font-semibold text-white">{s.name}</p>
                        <p className="text-xs text-slate-400">
                          {s.category} · {s.level !== null ? `${s.level}%` : 'Level not set'}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <IconAction
                          label="Edit"
                          onClick={() =>
                            setSkillDraft({
                              id: s.id,
                              name: s.name,
                              category: s.category,
                              hasLevel: s.level !== null,
                              level: s.level ?? 50,
                              sort_order: s.sort_order,
                            })
                          }
                          icon={<Pencil className="h-3.5 w-3.5" />}
                        />
                        <IconAction
                          label="Delete"
                          danger
                          onClick={() => deleteSkill(s.id).then(() => showOk('Skill deleted.')).catch(showErr)}
                          icon={<Trash2 className="h-3.5 w-3.5" />}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PROJECTS TAB */}
            {tab === 'projects' && (
              <div className="space-y-7">
                <form onSubmit={handleSaveProject} className="space-y-4">
                  <h2 className="font-display text-lg font-bold text-white">
                    {projDraft.id ? 'Edit Project' : 'Add Project'}
                  </h2>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Project Title"
                      required
                      value={projDraft.title}
                      onChange={(v) => setProjDraft({ ...projDraft, title: v })}
                    />
                    <Field
                      label="Category"
                      value={projDraft.category}
                      onChange={(v) => setProjDraft({ ...projDraft, category: v })}
                      placeholder="Web App, Software, Content..."
                    />
                  </div>

                  <TextAreaField
                    label="Description"
                    rows={3}
                    value={projDraft.description}
                    onChange={(v) => setProjDraft({ ...projDraft, description: v })}
                  />

                  <Field
                    label="Technologies (comma-separated)"
                    value={projDraft.technologiesText}
                    onChange={(v) => setProjDraft({ ...projDraft, technologiesText: v })}
                    placeholder="React, TypeScript, Tailwind CSS"
                  />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Demo Link (optional)"
                      type="url"
                      value={projDraft.demo_url}
                      onChange={(v) => setProjDraft({ ...projDraft, demo_url: v })}
                      placeholder="https://..."
                    />
                    <Field
                      label="GitHub Link (optional)"
                      type="url"
                      value={projDraft.github_url}
                      onChange={(v) => setProjDraft({ ...projDraft, github_url: v })}
                      placeholder="https://github.com/..."
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3 rounded-xl border border-sky-400/15 bg-[#03091a]/60 p-4">
                    <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-sky-400/30 bg-blue-600/20 px-4 text-xs font-semibold text-sky-100 hover:bg-blue-600/30">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{uploading ? 'Uploading...' : 'Upload Project Image'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handleUploadProjectImage}
                        className="hidden"
                      />
                    </label>
                    {projDraft.image_url && (
                      <span className="text-xs text-sky-300">Image attached</span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      className="btn-electric inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-5 text-xs font-semibold text-white"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{projDraft.id ? 'Update Project' : 'Save Project'}</span>
                    </button>
                    {projDraft.id && (
                      <button
                        type="button"
                        onClick={() =>
                          setProjDraft({
                            title: '',
                            description: '',
                            category: 'Software Development',
                            technologiesText: '',
                            image_url: null,
                            demo_url: '',
                            github_url: '',
                            sort_order: data.projects.length,
                          })
                        }
                        className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-slate-700 px-4 text-xs text-slate-300"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                <div className="divide-y divide-sky-400/10 border-t border-sky-400/12 pt-4">
                  {data.projects.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400">No projects added yet.</p>
                  ) : (
                    data.projects.map((p: ProjectItem) => (
                      <div key={p.id} className="flex items-start justify-between gap-4 py-4">
                        <div>
                          <p className="font-semibold text-white">{p.title}</p>
                          <p className="text-xs text-sky-300">{p.category}</p>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <IconAction
                            label="Edit"
                            onClick={() =>
                              setProjDraft({
                                id: p.id,
                                title: p.title,
                                description: p.description,
                                category: p.category,
                                technologiesText: p.technologies.join(', '),
                                image_url: p.image_url,
                                demo_url: p.demo_url ?? '',
                                github_url: p.github_url ?? '',
                                sort_order: p.sort_order,
                              })
                            }
                            icon={<Pencil className="h-3.5 w-3.5" />}
                          />
                          <IconAction
                            label="Delete"
                            danger
                            onClick={() => deleteProject(p.id).then(() => showOk('Project deleted.')).catch(showErr)}
                            icon={<Trash2 className="h-3.5 w-3.5" />}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* CERTIFICATES TAB */}
            {tab === 'certificates' && (
              <div className="space-y-7">
                <form onSubmit={handleSaveCertificate} className="space-y-4">
                  <h2 className="font-display text-lg font-bold text-white">
                    {certDraft.id ? 'Edit Certificate' : 'Add Certificate'}
                  </h2>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Certificate Title"
                      required
                      value={certDraft.title}
                      onChange={(v) => setCertDraft({ ...certDraft, title: v })}
                    />
                    <Field
                      label="Issuer"
                      value={certDraft.issuer}
                      onChange={(v) => setCertDraft({ ...certDraft, issuer: v })}
                    />
                  </div>
                  <Field
                    label="Date"
                    value={certDraft.issue_date}
                    onChange={(v) => setCertDraft({ ...certDraft, issue_date: v })}
                    placeholder="e.g. November 2026"
                  />
                  <TextAreaField
                    label="Description"
                    rows={3}
                    value={certDraft.description}
                    onChange={(v) => setCertDraft({ ...certDraft, description: v })}
                  />

                  <div className="flex flex-wrap items-center gap-3 rounded-xl border border-sky-400/15 bg-[#03091a]/60 p-4">
                    <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-sky-400/30 bg-blue-600/20 px-4 text-xs font-semibold text-sky-100 hover:bg-blue-600/30">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{uploading ? 'Uploading...' : 'Upload Image or PDF'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
                        onChange={handleUploadCertFile}
                        className="hidden"
                      />
                    </label>
                    {certDraft.file_url && (
                      <span className="text-xs text-sky-300">
                        File attached ({certDraft.file_type.toUpperCase()})
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      className="btn-electric inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-5 text-xs font-semibold text-white"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{certDraft.id ? 'Update Certificate' : 'Save Certificate'}</span>
                    </button>
                    {certDraft.id && (
                      <button
                        type="button"
                        onClick={() =>
                          setCertDraft({
                            title: '',
                            issuer: '',
                            issue_date: '',
                            description: '',
                            file_url: null,
                            file_type: 'image',
                            sort_order: data.certificates.length,
                          })
                        }
                        className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-slate-700 px-4 text-xs text-slate-300"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                <div className="divide-y divide-sky-400/10 border-t border-sky-400/12 pt-4">
                  {data.certificates.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400">
                      No certificates uploaded yet.
                    </p>
                  ) : (
                    data.certificates.map((c: CertificateItem) => (
                      <div key={c.id} className="flex items-start justify-between gap-4 py-4">
                        <div>
                          <p className="font-semibold text-white">{c.title}</p>
                          <p className="text-xs text-slate-400">
                            {[c.issuer, c.issue_date].filter(Boolean).join(' · ') || 'Certificate'}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <IconAction
                            label="Edit"
                            onClick={() => setCertDraft(c)}
                            icon={<Pencil className="h-3.5 w-3.5" />}
                          />
                          <IconAction
                            label="Delete"
                            danger
                            onClick={() =>
                              deleteCertificate(c.id).then(() => showOk('Certificate deleted.')).catch(showErr)
                            }
                            icon={<Trash2 className="h-3.5 w-3.5" />}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* SOCIAL MEDIA TAB */}
            {tab === 'social' && (
              <div className="space-y-7">
                <form onSubmit={handleSaveSocial} className="space-y-4">
                  <h2 className="font-display text-lg font-bold text-white">
                    {socialDraft.id ? 'Edit Social Link' : 'Add Social Platform'}
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Platform"
                      required
                      value={socialDraft.platform}
                      onChange={(v) => setSocialDraft({ ...socialDraft, platform: v })}
                      placeholder="Instagram, TikTok, YouTube, LinkedIn..."
                    />
                    <Field
                      label="Display Label"
                      value={socialDraft.label}
                      onChange={(v) => setSocialDraft({ ...socialDraft, label: v })}
                      placeholder="e.g. @muhammadrafif"
                    />
                  </div>
                  <Field
                    label="Profile URL"
                    type="url"
                    value={socialDraft.url}
                    onChange={(v) => setSocialDraft({ ...socialDraft, url: v })}
                    placeholder="https://..."
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      className="btn-electric inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-5 text-xs font-semibold text-white"
                    >
                      <Plus className="h-4 w-4" />
                      <span>{socialDraft.id ? 'Update Link' : 'Save Link'}</span>
                    </button>
                    {socialDraft.id && (
                      <button
                        type="button"
                        onClick={() =>
                          setSocialDraft({
                            platform: '',
                            label: '',
                            url: '',
                            sort_order: data.socialLinks.length,
                          })
                        }
                        className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-slate-700 px-4 text-xs text-slate-300"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>

                <div className="divide-y divide-sky-400/10 border-t border-sky-400/12 pt-4">
                  {data.socialLinks.map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-4 py-3.5">
                      <div className="min-w-0">
                        <p className="font-semibold text-white">{s.label || s.platform}</p>
                        <p className="truncate text-xs text-slate-400">
                          {s.url || 'No URL set yet'}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <IconAction
                          label="Edit"
                          onClick={() => setSocialDraft(s)}
                          icon={<Pencil className="h-3.5 w-3.5" />}
                        />
                        <IconAction
                          label="Delete"
                          danger
                          onClick={() => deleteSocialLink(s.id).then(() => showOk('Link removed.')).catch(showErr)}
                          icon={<Trash2 className="h-3.5 w-3.5" />}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* BACKGROUND MUSIC TAB */}
            {tab === 'music' && (
              <div className="space-y-5">
                <h2 className="font-display text-lg font-bold text-white">
                  Background Music (Owner Only)
                </h2>
                <p className="text-sm text-slate-400">
                  The site stays completely silent until you upload an MP3 here. Once uploaded, it
                  plays automatically and loops — visitors can only play/pause, mute/unmute, and
                  adjust volume, never switch songs.
                </p>

                <Field
                  label="Track Title"
                  value={profileForm.music_title}
                  onChange={(v) => setProfileForm({ ...profileForm, music_title: v })}
                  placeholder="Displayed to visitors inside the player"
                />

                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-sky-400/15 bg-[#03091a]/60 p-5">
                  <label className="btn-electric inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-5 text-xs font-semibold text-white">
                    <Upload className="h-4 w-4" />
                    <span>{uploading ? 'Uploading MP3...' : 'Upload MP3 File'}</span>
                    <input
                      type="file"
                      accept="audio/mpeg,audio/mp3,.mp3"
                      onChange={handleUploadMusic}
                      className="hidden"
                    />
                  </label>
                  {profileForm.music_url && (
                    <button
                      type="button"
                      onClick={async () => {
                        const next = { ...profileForm, music_url: null, music_title: '' };
                        setProfileForm(next);
                        await saveProfile(next);
                        showOk('Background track removed.');
                      }}
                      className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-rose-400/30 px-4 text-xs font-medium text-rose-200 hover:bg-rose-500/10"
                    >
                      Remove Track
                    </button>
                  )}
                </div>

                {sanitizeMediaUrl(profileForm.music_url) && (
                  <div className="space-y-2 rounded-xl border border-sky-400/15 bg-[#03091a]/60 p-4">
                    <p className="text-xs font-medium text-sky-300">Current Track Preview</p>
                    <audio
                      controls
                      src={sanitizeMediaUrl(profileForm.music_url)!}
                      className="w-full"
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await saveProfile(profileForm);
                      showOk('Music settings saved.');
                    } catch (err) {
                      showErr(err);
                    }
                  }}
                  className="btn-electric inline-flex min-h-[44px] cursor-pointer items-center rounded-xl px-6 text-xs font-semibold text-white"
                >
                  Save Track Title
                </button>
              </div>
            )}

            {/* INBOX TAB */}
            {tab === 'inbox' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-white">Contact Messages</h2>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {messages.length} total
                  </span>
                </div>

                {messages.length === 0 ? (
                  <p className="rounded-xl border border-sky-400/12 bg-[#03091a]/50 py-10 text-center text-sm text-slate-400">
                    No messages received yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {messages.map((m) => (
                      <article
                        key={m.id}
                        className={`rounded-xl border p-4 ${
                          m.is_read
                            ? 'border-sky-400/12 bg-[#03091a]/50'
                            : 'border-sky-400/35 bg-blue-950/30'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-white">
                              {m.subject || 'No subject'}
                            </p>
                            <p className="mt-0.5 text-xs text-sky-300">
                              {m.name} · {m.email} · {formatShortDate(m.created_at)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                markMessageRead(m.id, !m.is_read).catch(showErr)
                              }
                              className="cursor-pointer rounded-lg border border-sky-400/20 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:border-sky-400/45"
                            >
                              {m.is_read ? 'Mark unread' : 'Mark read'}
                            </button>
                            <IconAction
                              label="Delete message"
                              danger
                              onClick={() => deleteMessage(m.id).then(() => showOk('Message deleted.')).catch(showErr)}
                              icon={<Trash2 className="h-3.5 w-3.5" />}
                            />
                          </div>
                        </div>
                        <p className="mt-3 text-sm leading-relaxed text-slate-300 whitespace-pre-line">
                          {m.message}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* WEBSITE SETTINGS TAB */}
            {tab === 'settings' && (
              <form onSubmit={handleSaveProfile} className="space-y-5">
                <h2 className="font-display text-lg font-bold text-white">Website Settings</h2>
                <Field
                  label="Intro Subtitle"
                  value={profileForm.intro_subtitle}
                  onChange={(v) => setProfileForm({ ...profileForm, intro_subtitle: v })}
                />
                <Field
                  label="Website Title (Browser Tab)"
                  value={profileForm.site_title}
                  onChange={(v) => setProfileForm({ ...profileForm, site_title: v })}
                />
                <TextAreaField
                  label="Meta Description"
                  rows={3}
                  value={profileForm.site_description}
                  onChange={(v) => setProfileForm({ ...profileForm, site_description: v })}
                />
                <Field
                  label="Footer Note"
                  value={profileForm.footer_note}
                  onChange={(v) => setProfileForm({ ...profileForm, footer_note: v })}
                />

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="submit"
                    className="btn-electric inline-flex min-h-[46px] cursor-pointer items-center rounded-xl px-6 text-sm font-semibold text-white"
                  >
                    Save Settings
                  </button>
                  {!isSupabaseReady && (
                    <button
                      type="button"
                      onClick={() => {
                        resetLocalDraft();
                        showOk('Local draft reset to defaults.');
                      }}
                      className="inline-flex min-h-[46px] cursor-pointer items-center rounded-xl border border-slate-700 px-5 text-xs font-medium text-slate-300 hover:border-rose-400/40 hover:text-rose-200"
                    >
                      Reset Local Draft
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  required,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-300">{label}</label>
      <input
        type={type}
        required={required}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-xl border border-sky-400/20 bg-[#03091a]/80 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
      />
    </div>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  rows = 4,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  rows?: number;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-300">{label}</label>
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full resize-y rounded-xl border border-sky-400/20 bg-[#03091a]/80 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
      />
    </div>
  );
}

function IconAction({
  label,
  icon,
  onClick,
  danger,
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
        danger
          ? 'border-slate-700 text-slate-400 hover:border-rose-400/45 hover:text-rose-200'
          : 'border-sky-400/20 text-slate-300 hover:border-sky-400/45 hover:text-sky-200'
      }`}
    >
      {icon}
    </button>
  );
}
