import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import QRCode from 'qrcode'
import { BREAD_BY_ID } from '../data/breads'
import { useGameStore } from '../store'
import { formatCountdown } from '../features/battle/helpers'
import '../features/battle/victory.css'

export default function VictoryPage() {
  const navigate = useNavigate()
  const victory = useGameStore((s) => s.lastVictory)
  const redeemVictory = useGameStore((s) => s.redeemVictory)
  const [now, setNow] = useState(() => Date.now())
  const [qr, setQr] = useState<string | null>(null)

  const finished = !victory || victory.redeemed || victory.expiresAt <= now
  useEffect(() => {
    if (finished) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [finished])

  const code = victory?.code
  useEffect(() => {
    if (!code) return
    let cancelled = false
    QRCode.toString(code, { type: 'svg', margin: 0, color: { dark: '#1a1a2e', light: '#ffffff' } })
      .then((svg) => { if (!cancelled) setQr(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`) })
      .catch((err) => { console.error('QR generation failed', err); if (!cancelled) setQr(null) })
    return () => { cancelled = true }
  }, [code])

  const bread = victory ? BREAD_BY_ID[victory.breadId] : undefined
  if (!victory || !bread) {
    return (
      <main className="page victory victory--empty" data-testid="victory-page">
        <h1>No victory to show</h1>
        <p>Beat a bread in battle to earn a code.</p>
        <Link className="btn" to="/">Back to the hunt</Link>
      </main>
    )
  }

  const remaining = victory.expiresAt - now
  const expired = remaining <= 0
  const unusable = expired || victory.redeemed
  const status = victory.redeemed
    ? 'Claimed · one loaf per code'
    : expired
      ? 'Code expired'
      : `Valid for ${formatCountdown(remaining)} · one loaf per code`

  return (
    <main className="page victory" data-testid="victory-page">
      <div className="victory__eyebrow">VICTORY</div>
      <h1>You beat the {bread.name}!</h1>
      <p className="victory__sub">
        Show this code at the counter to claim your loaf. +{victory.xp} XP · added to your Basket.
      </p>

      <section className="victory__card">
        <div className={`victory__qr${unusable ? ' is-dim' : ''}`} data-testid="victory-qr">
          {qr ? <img src={qr} alt={`QR code ${victory.code}`} /> : <div className="victory__qr-ph" />}
        </div>
        <div className="victory__code" data-testid="victory-code">{victory.code}</div>
        <div className={`victory__pill${unusable ? ' victory__pill--off' : ''}`} data-testid="victory-status">
          {status}
        </div>
        {!unusable && (
          <button className="victory__redeem" onClick={redeemVictory}>Demo: mark as claimed at counter</button>
        )}
      </section>

      <section className="victory__joined">
        <div className="victory__thumb" aria-hidden="true" />
        <div>
          <strong>{bread.name} joined your Basket</strong>
          <div className="victory__meta">{bread.rarity} · {bread.weightG}g loaf · tradable</div>
        </div>
      </section>

      <button className="btn victory__cta" onClick={() => navigate('/slice')}>Got it home? Slice it</button>
      <button className="btn btn--ghost victory__cta" onClick={() => navigate('/')}>Back to the hunt</button>
    </main>
  )
}
