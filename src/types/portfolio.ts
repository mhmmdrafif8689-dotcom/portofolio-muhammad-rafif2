export type SkillCategory =
  | 'Programming'
  | 'Web Development'
  | 'Technology'
  | 'Business'
  | 'Content Creation'
  | 'Creative Skills';

export const SKILL_CATEGORIES: SkillCategory[] = [
  'Programming',
  'Web Development',
  'Technology',
  'Business',
  'Content Creation',
  'Creative Skills',
];

export interface ProfileSettings {
  id: number;
  full_name: string;
  hero_greeting: string;
  tagline: string;
  about_headline: string;
  about_body: string;
  interests: string[];
  profile_image_url: string | null;
  location: string;
  contact_email: string;
  music_url: string | null;
  music_title: string;
  intro_subtitle: string;
  site_title: string;
  site_description: string;
  footer_note: string;
  updated_at?: string;
}

export interface EducationItem {
  id: string;
  institution: string;
  program: string;
  period: string;
  description: string;
  sort_order: number;
}

export interface SkillItem {
  id: string;
  name: string;
  category: SkillCategory;
  /** Null means the owner has not set a proficiency level yet. */
  level: number | null;
  sort_order: number;
}

export interface ProjectItem {
  id: string;
  title: string;
  description: string;
  category: string;
  technologies: string[];
  image_url: string | null;
  demo_url: string | null;
  github_url: string | null;
  sort_order: number;
}

export interface CertificateItem {
  id: string;
  title: string;
  issuer: string;
  issue_date: string;
  description: string;
  file_url: string | null;
  file_type: 'image' | 'pdf';
  sort_order: number;
}

export interface SocialLinkItem {
  id: string;
  platform: string;
  label: string;
  url: string;
  sort_order: number;
}

export interface ContactMessageItem {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface PortfolioData {
  profile: ProfileSettings;
  educations: EducationItem[];
  skills: SkillItem[];
  projects: ProjectItem[];
  certificates: CertificateItem[];
  socialLinks: SocialLinkItem[];
}
