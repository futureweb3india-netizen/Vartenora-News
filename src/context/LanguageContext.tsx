import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { LanguageContextType, LanguageItem } from '../types/language';
import { SUPPORTED_LANGUAGES, UI_DICTIONARY } from '../data/languages';
import { getTranslatedArticle, getTranslatedBreakingNews } from '../data/translations';
import { NewsArticle, LiveBreakingAlert } from '../types/news';

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const GOOGLE_TRANSLATE_COOKIE = 'googtrans';

function setCookie(name: string, value: string, days: number = 30) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  const domain = window.location.hostname;
  document.cookie = `${name}=${value}; expires=${expires}; path=/;`;
  // Also set on parent domain if applicable
  if (domain && domain.includes('.')) {
    const parts = domain.split('.');
    if (parts.length > 2) {
      const parentDomain = '.' + parts.slice(-2).join('.');
      document.cookie = `${name}=${value}; expires=${expires}; path=/; domain=${parentDomain};`;
    }
  }
}

function clearCookie(name: string) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
  const domain = window.location.hostname;
  if (domain && domain.includes('.')) {
    const parts = domain.split('.');
    if (parts.length > 2) {
      const parentDomain = '.' + parts.slice(-2).join('.');
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${parentDomain};`;
    }
  }
}

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentLanguage, setCurrentLanguage] = useState<string>(() => {
    try {
      return localStorage.getItem('vartenora_selected_lang') || 'hi';
    } catch {
      return 'hi';
    }
  });

  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [isLanguageModalOpen, setIsLanguageModalOpen] = useState<boolean>(false);

  const currentLanguageItem =
    SUPPORTED_LANGUAGES.find((lang) => lang.code === currentLanguage) || SUPPORTED_LANGUAGES[0];

  // Sync translation via Google Translate widget
  const applyGoogleTranslate = useCallback((targetCode: string) => {
    setIsTranslating(true);
    try {
      if (targetCode === 'hi') {
        clearCookie(GOOGLE_TRANSLATE_COOKIE);
      } else {
        setCookie(GOOGLE_TRANSLATE_COOKIE, `/hi/${targetCode}`);
      }

      // Try triggering the select element inside .goog-te-combo
      const triggerSelect = (): boolean => {
        const select = document.querySelector('.goog-te-combo') as HTMLSelectElement | null;
        if (select) {
          select.value = targetCode;
          select.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        }
        return false;
      };

      if (!triggerSelect()) {
        // Retry for up to 5 seconds if script is still rendering widget
        let attempts = 0;
        const intervalId = setInterval(() => {
          attempts++;
          if (triggerSelect() || attempts > 25) {
            clearInterval(intervalId);
          }
        }, 200);
      }
    } catch (e) {
      console.warn('Failed to dispatch Google translate event:', e);
    } finally {
      setTimeout(() => {
        setIsTranslating(false);
      }, 400);
    }
  }, []);

  // When mounted or language changes, ensure Google Translate and document lang reflect it
  useEffect(() => {
    try {
      document.documentElement.lang = currentLanguage || 'hi';
      document.documentElement.dir = currentLanguage === 'ur' || currentLanguage === 'ar' ? 'rtl' : 'ltr';
      window.dispatchEvent(new CustomEvent('vartenora:languageChange', { detail: { language: currentLanguage } }));
    } catch (e) {
      // safe fallback
    }

    if (currentLanguage && currentLanguage !== 'hi') {
      applyGoogleTranslate(currentLanguage);
    }
  }, [currentLanguage, applyGoogleTranslate]);

  const changeLanguage = useCallback(
    async (code: string) => {
      setCurrentLanguage(code);
      try {
        localStorage.setItem('vartenora_selected_lang', code);
        document.documentElement.lang = code;
        document.documentElement.dir = code === 'ur' || code === 'ar' ? 'rtl' : 'ltr';
      } catch (e) {
        // localStorage or document access error handling
      }
      applyGoogleTranslate(code);
    },
    [applyGoogleTranslate]
  );

  const resetLanguage = useCallback(() => {
    changeLanguage('hi');
  }, [changeLanguage]);

  const openLanguageModal = useCallback(() => setIsLanguageModalOpen(true), []);
  const closeLanguageModal = useCallback(() => setIsLanguageModalOpen(false), []);

  // UI Translation lookup with enhanced multilingual fallback
  const t = useCallback(
    (key: string, defaultText?: string): string => {
      const dict = UI_DICTIONARY[key];
      if (dict) {
        if (dict[currentLanguage]) {
          return dict[currentLanguage];
        }
        // For non-Hindi language selections without explicit translation, prefer English if available
        if (currentLanguage !== 'hi' && dict['en']) {
          return dict['en'];
        }
        if (dict['hi']) {
          return dict['hi'];
        }
      }
      return defaultText || key;
    },
    [currentLanguage]
  );

  // Article translation helper
  const translateArticle = useCallback(
    (article: NewsArticle): NewsArticle => {
      return getTranslatedArticle(article, currentLanguage);
    },
    [currentLanguage]
  );

  // Breaking news translation helper
  const translateBreakingNews = useCallback(
    (item: LiveBreakingAlert): LiveBreakingAlert => {
      return getTranslatedBreakingNews(item, currentLanguage);
    },
    [currentLanguage]
  );

  return (
    <LanguageContext.Provider
      value={{
        currentLanguage,
        currentLanguageItem,
        isTranslating,
        changeLanguage,
        resetLanguage,
        isLanguageModalOpen,
        openLanguageModal,
        closeLanguageModal,
        t,
        translateArticle,
        translateBreakingNews,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

