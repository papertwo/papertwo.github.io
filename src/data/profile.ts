import profileData from './profile.json';

export type Lang = 'zh' | 'en';

export interface LocalizedText {
  zh: string;
  en: string;
}

export interface Project {
  title: LocalizedText;
  description: LocalizedText;
  stack: string[];
  repo?: string;
  demo?: string;
}

export interface Social {
  label: string;
  url: string;
}

export interface Profile {
  name: string;
  nameEn: string;
  avatarText: string;
  role: LocalizedText;
  tagline: LocalizedText;
  about: LocalizedText;
  location: LocalizedText;
  email: string;
  socials: Social[];
  skills: Record<Lang, string[]>;
  projects: Project[];
}

// 数据放在 JSON 中，便于本地博客工作台安全读写。
export const profile = profileData as Profile;
