import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BREADS, TOTAL_BREADS, getBread } from '../data/breads'
import { isBreadLocked } from '../domain/premium'
import type { BreadType } from '../domain/types'
import { useGameStore } from '../store'
import BreadCard from '../features/basket/BreadCard'
import '../features/basket/basket.css'

const FILTERS: ('All' | BreadType)[] = ['All', 'Crusty', 'Long', 'Soft']

export default function BasketPage() {
  const basket = useGameStore((s) => s.basket)
  const isPremium = useGameStore((s) => s.isPremium)
  const seedDemoBasket = useGameStore((s) => s.seedDemoBasket)
  const [filter, setFilter] = useState<'All' | BreadType>('All')
  const [tradeNote, setTradeNote] = useState(false)

  const owned = basket.map(getBread)
  const shown = owned.filter((b) => filter === 'All' || b.type === filter)
  const lockedUpsell = isPremium
    ? []
    : BREADS.filter((b) => b.premium && !basket.includes(b.id) && (filter === 'All' || b.type === filter))
  const friendTarget = owned.find((b) => b.id === 'bloomer')

  return (
    <main className="page basket-page" data-testid="basket-page">
      <div className="basket-page__head">
        <div>
          <p className="basket-page__count">{owned.length} of {TOTAL_BREADS} breads found</p>
          <h1>Your Basket</h1>
        </div>
        <button type="button" className="btn btn--dark basket-page__trade" onClick={() => setTradeNote(true)}>
          <span aria-hidden="true">⇄</span> Trade
        </button>
      </div>
      {tradeNote && <p className="basket-note" role="status">Trading is coming soon (demo).</p>}

      <div className="chips" role="group" aria-label="Filter by type">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            className={`chip${filter === f ? ' chip--active' : ''}`}
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="basket-empty">No {filter.toLowerCase()} breads yet.</p>
      ) : (
        <div className="bread-grid" data-testid="bread-grid">
          {shown.map((b) => (
            <BreadCard key={b.id} bread={b} locked={isBreadLocked(b, isPremium)} />
          ))}
        </div>
      )}

      {lockedUpsell.length > 0 && (
        <section data-testid="premium-upsell">
          <h2 className="basket-section">Premium doughs</h2>
          <div className="bread-grid">
            {lockedUpsell.map((b) => <BreadCard key={b.id} bread={b} locked />)}
          </div>
          <p className="basket-note"><Link to="/premium">Go Premium to hunt these</Link></p>
        </section>
      )}

      {friendTarget && (
        <div className="friend-banner" data-testid="friend-banner">
          <span className="friend-banner__avatar">JM</span>
          <span className="friend-banner__text">
            [Friend] offers a <strong>Cornish Split</strong> for your <strong>Bloomer</strong>
          </span>
          <button type="button" className="btn" onClick={() => setTradeNote(true)}>View</button>
        </div>
      )}

      <div className="basket-demo">
        <button type="button" className="btn" onClick={seedDemoBasket}>Load demo basket</button>
      </div>
    </main>
  )
}
