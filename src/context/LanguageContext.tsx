import { useEffect, useState, type ReactNode } from 'react'
import { TRANSLATIONS } from '../data/translations'
import type { SupportedLanguage } from '../types'
import { LanguageContext } from './contextStore'

const STORAGE_KEY = 'janasathi_language'

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    if (typeof window === 'undefined') return 'en'
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === 'en' || stored === 'te' || stored === 'hi') {
      return stored
    }
    return 'en'
  })

  useEffect(() => {
    document.documentElement.lang = language
    window.localStorage.setItem(STORAGE_KEY, language)
  }, [language])

  const setLanguage = (next: SupportedLanguage) => {
    setLanguageState(next)
  }

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t: TRANSLATIONS[language],
      }}
    >
      {children}
    </LanguageContext.Provider>
  )
}
