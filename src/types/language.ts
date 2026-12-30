import { NewsArticle, LiveBreakingAlert } from './news';

export interface LanguageItem {
  code: string;
  nameHi: string;
  nameNative: string;
  nameEn: string;
  flag: string;
  category: 'popular' | 'indian' | 'international';
  script?: string;
}

export interface LanguageContextType {
  currentLanguage: string;
  currentLanguageItem: LanguageItem;
  isTranslating: boolean;
  changeLanguage: (code: string) => Promise<void>;
  resetLanguage: () => void;
  isLanguageModalOpen: boolean;
  openLanguageModal: () => void;
  closeLanguageModal: () => void;
  t: (key: string, defaultText?: string) => string;
  translateArticle: (article: NewsArticle) => NewsArticle;
  translateBreakingNews: (item: LiveBreakingAlert) => LiveBreakingAlert;
}

