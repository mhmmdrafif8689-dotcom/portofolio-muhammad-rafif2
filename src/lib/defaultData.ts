import type { PortfolioData } from '../types/portfolio';

/**
 * Ground-truth initial data strictly reflecting Muhammad Rafif's stated identity.
 * No work experience, achievements, certificates, projects, or skill levels are invented.
 */
export const DEFAULT_PORTFOLIO_DATA: PortfolioData = {
  profile: {
    id: 1,
    full_name: 'Muhammad Rafif',
    hero_greeting: "HELLO, I'M",
    tagline:
      'Computer Science Student | Technology Enthusiast | Content Creator | Business Enthusiast',
    about_headline: 'Building a future across technology, software, and digital media.',
    about_body:
      'Saya Muhammad Rafif, mahasiswa Program Studi Ilmu Komputer di Universitas Negeri Medan. Saya memiliki ketertarikan kuat pada dunia Information Technology, pemrograman, dan pengembangan perangkat lunak, sekaligus mengeksplorasi bisnis, kewirausahaan, serta pembuatan konten digital dan personal branding.',
    interests: [
      'Information Technology',
      'Programming',
      'Software Development',
      'Business and Entrepreneurship',
      'Social Media Content Creation',
      'Digital Technology',
      'Personal Branding',
    ],
    profile_image_url: null,
    location: 'Medan, Indonesia',
    contact_email: '',
    music_url: null,
    music_title: '',
    intro_subtitle: 'WELCOME TO MY DIGITAL WORLD',
    site_title: 'Muhammad Rafif — Personal Portfolio',
    site_description:
      'Personal portfolio website for Muhammad Rafif, Computer Science Student at Universitas Negeri Medan.',
    footer_note: 'Muhammad Rafif · Universitas Negeri Medan',
  },
  educations: [
    {
      id: 'edu-unimed',
      institution: 'Universitas Negeri Medan',
      program: 'Program Studi Ilmu Komputer',
      period: '',
      description:
        'Mempelajari fondasi ilmu komputer, pemrograman, dan pengembangan teknologi digital.',
      sort_order: 0,
    },
  ],
  skills: [
    {
      id: 'skill-programming',
      name: 'Programming',
      category: 'Programming',
      level: null,
      sort_order: 0,
    },
    {
      id: 'skill-web',
      name: 'Web Development',
      category: 'Web Development',
      level: null,
      sort_order: 1,
    },
    {
      id: 'skill-tech',
      name: 'Information Technology',
      category: 'Technology',
      level: null,
      sort_order: 2,
    },
    {
      id: 'skill-business',
      name: 'Business & Entrepreneurship',
      category: 'Business',
      level: null,
      sort_order: 3,
    },
    {
      id: 'skill-content',
      name: 'Social Media Content Creation',
      category: 'Content Creation',
      level: null,
      sort_order: 4,
    },
    {
      id: 'skill-creative',
      name: 'Personal Branding',
      category: 'Creative Skills',
      level: null,
      sort_order: 5,
    },
  ],
  projects: [],
  certificates: [],
  socialLinks: [
    { id: 'soc-instagram', platform: 'Instagram', label: 'Instagram', url: '', sort_order: 0 },
    { id: 'soc-tiktok', platform: 'TikTok', label: 'TikTok', url: '', sort_order: 1 },
    { id: 'soc-youtube', platform: 'YouTube', label: 'YouTube', url: '', sort_order: 2 },
    { id: 'soc-linkedin', platform: 'LinkedIn', label: 'LinkedIn', url: '', sort_order: 3 },
  ],
};
