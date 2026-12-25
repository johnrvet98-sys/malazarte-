import { useEffect, useState } from 'react'
import { iniciarLenis, ScrollTrigger } from './lib/motion'
import Preloader from './components/Preloader'
import Header from './components/Header'
import Hero from './components/Hero'
import ChairExperience from './components/ChairExperience'
import Services from './components/Services'
import RatingSection from './components/RatingSection'
import Barbers from './components/Barbers'
import Gallery from './components/Gallery'
import Products from './components/Products'
import Plans from './components/Plans'
import GiftCard from './components/GiftCard'
import FAQ from './components/FAQ'
import FinalChair from './components/FinalChair'
import Footer from './components/Footer'
import BookingFlow from './components/BookingFlow'

export default function App() {
  const [pronto, setPronto] = useState(false)
  useEffect(() => { iniciarLenis() }, [])
  useEffect(() => { if (pronto) requestAnimationFrame(() => ScrollTrigger.refresh()) }, [pronto])
  return (
    <>
      <Preloader onFim={() => setPronto(true)} />
      <Header />
      <main>
        <Hero pronto={pronto} />
        <ChairExperience />
        <Services />
        <RatingSection />
        <Barbers />
        <Gallery />
        <Products />
        <Plans />
        <GiftCard />
        <FAQ />
        <FinalChair />
      </main>
      <Footer />
      <BookingFlow />
    </>
  )
}
