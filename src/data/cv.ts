import type { LocalizedText } from './profile';
import cvData from './cv.json';

export interface CvItem {
  role: LocalizedText;
  org: LocalizedText;
  period: string;
  bullets: LocalizedText[];
}

/**
 * 简历数据 —— 中英双语，页面会自动按语言取用。
 * 简历页右上角有「打印 / 导出 PDF」按钮。
 */
export interface CvData {
  summary: LocalizedText;
  experience: CvItem[];
  education: CvItem[];
  skills: Record<'zh' | 'en', string[]>;
}

export const cv = cvData as CvData;
