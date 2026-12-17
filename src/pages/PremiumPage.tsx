import { Link } from 'react-router-dom'
import { BREADS } from '../data/breads'
import { isBreadLocked } from '../domain/premium'
import { useGameStore } from '../store'
import '../features/premium/premium.css'

const BENEFITS = [
  'Premium doughs appear on the hunt map',
  'Battle premium breads and claim them',
  'Premium breads unlocked in your basket',
  'Exclusive Legendary and Rare loaves',
]

export default function PremiumPage() {
  const isPremium = useGameStore((s) => s.isPremium)
  const setPremium = useGameStore((s) => s.setPremium)
  const locked = BREADS.filter((b) => isBreadLocked(b, isPremium))

  return (
    <main className="page premium-page" data-testid="premium-page">
      <div className="premium-hero">
        <span className="premium-hero__badge">PREMIUM</span>
        <h1>Baguté Premium</h1>
        <p className="premium-price">£3.99 <small>/ month</small></p>
      </div>

      <ul className="premium-benefits" aria-label="Benefits">
        {BENEFITS.map((b) => <li key={b}>{b}</li>)}
      </ul>

      {isPremium ? (
        <>
          <p className="premium-status" role="status">You are a Premium member</p>
          <button type="button" className="btn btn--ghost premium-cta" onClick={() => setPremium(false)}>
            Cancel subscription (demo)
          </button>
        </>
      ) : (
        <button type="button" className="btn premium-cta" onClick={() => setPremium(true)}>
          Start Premium: £3.99/mo
        </button>
      )}

      <div className="premium-demo">
        <span>Demo mode: no real payment is taken. Premium is {isPremium ? 'ON' : 'OFF'}.</span>
        <button type="button" className="btn btn--ghost" onClick={() => setPremium(!isPremium)}>
          Toggle premium (demo)
        </button>
      </div>

      {locked.length > 0 && (
        <section className="premium-locked" data-testid="premium-locked">
          <h2>Locked premium breads</h2>
          <ul>
            {locked.map((b) => (
              <li key={b.id}><span>🔒 {b.name}</span><span>{b.rarity}</span></li>
            ))}
          </ul>
        </section>
      )}
      <Link to="/basket" className="premium-back">Back to basket</Link>
    </main>
  )
}
