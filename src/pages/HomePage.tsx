import { useState } from 'react'
import { CinematicIntro } from '../components/intro/CinematicIntro'
import { HeroSection } from '../components/home/HeroSection'
import { GovernmentIntelligenceSection } from '../components/home/GovernmentIntelligenceSection'
import { PurposeSection } from '../components/home/PurposeSection'
import { NextStepSection } from '../components/home/NextStepSection'
import { useMotionPreference } from '../context/contextStore'

export function HomePage() {
  const { shouldShowIntro } = useMotionPreference()
  const [introActive, setIntroActive] = useState<boolean>(shouldShowIntro)

  return (
    <>
      {introActive && shouldShowIntro && (
        <CinematicIntro onComplete={() => setIntroActive(false)} />
      )}
      <HeroSection introActive={introActive && shouldShowIntro} />
      <GovernmentIntelligenceSection />
      <PurposeSection />
      <NextStepSection />
    </>
  )
}
