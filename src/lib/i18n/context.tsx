"use client";

import React, { createContext, useContext, useState } from "react";
import { useRouter } from "next/navigation";
import type { Locale, LocalizedText } from "@/types/profile";
import { getDictionary, type Dictionary } from "./dictionaries";

interface I18nContextValue {
  locale: Locale;
  dict: Dictionary;
  setLocale: (next: Locale) => void;
  tText: (text: LocalizedText) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const router = useRouter();

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    document.cookie = `ihcv_locale=${next}; path=/; max-age=31536000; SameSite=Lax`;
    router.refresh();
  };

  const dict = getDictionary(locale);
  const tText = (text: LocalizedText) => text[locale] ?? text.en;

  return (
    <I18nContext.Provider value={{ locale, dict, setLocale, tText }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return ctx;
}
