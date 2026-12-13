import { CinematicIntro } from '../components/intro/CinematicIntro'
import { HeroSection } from '../components/home/HeroSection'
import { MonolithChapters } from '../components/home/MonolithChapters'

export function HomePage() {
  return (
    <>
      <CinematicIntro />
      <HeroSection />
      <MonolithChapters />
    </>
  )
}
