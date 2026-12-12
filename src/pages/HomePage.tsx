import { CinematicIntro } from '../components/intro/CinematicIntro'
import { CapabilitiesSection } from '../components/home/CapabilitiesSection'
import { GovernmentIntelligenceSection } from '../components/home/GovernmentIntelligenceSection'
import { HeroSection } from '../components/home/HeroSection'
import { HowItWorksSection } from '../components/home/HowItWorksSection'
import { NextStepSection } from '../components/home/NextStepSection'
import { PurposeSection } from '../components/home/PurposeSection'

export function HomePage() {
  return (
    <>
      <CinematicIntro />
      <HeroSection />
      <GovernmentIntelligenceSection />
      <CapabilitiesSection />
      <PurposeSection />
      <HowItWorksSection />
      <NextStepSection />
    </>
  )
}
