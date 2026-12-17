import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { detectLoaf } from '../domain/loafDetect'
import {
  MAX_SLICES, MIN_SLICES, cutCount, lunchIdea, sliceThicknessCm,
} from '../domain/slicing'
import SliceOverlay, { type LoafGeometry } from '../features/slice/SliceOverlay'
import { NumberField, Sources } from '../features/slice/SliceControls'
import { loadLoafImage, type LoafImage } from '../features/slice/imageData'
import {
  MAX_CRUST_CM, MAX_LENGTH_CM, MAX_THICKNESS_CM, MIN_LENGTH_CM, MIN_THICKNESS_CM,
  effectiveSlices, loadSettings, saveSettings, type SliceSettings,
} from '../features/slice/settings'
import '../features/slice/slice.css'

type Status = 'detected' | 'clipped' | 'manual'

const SAMPLE_URL = `${import.meta.env.BASE_URL}sample-baguette.svg`

const fmt = (n: number) => (Math.round(n * 10) / 10).toString()

function defaultGeometry(w: number, h: number): LoafGeometry {
  return {
    start: { x: w * 0.15, y: h / 2 },
    end: { x: w * 0.85, y: h / 2 },
    halfWidth: h * 0.2,
  }
}

export default function SlicePage() {
  const [settings, setSettings] = useState<SliceSettings>(loadSettings)
  const [image, setImage] = useState<LoafImage | null>(null)
  const [loaf, setLoaf] = useState<LoafGeometry | null>(null)
  const [status, setStatus] = useState<Status>('manual')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(0)
  const imageRef = useRef<LoafImage | null>(null)
  const loadId = useRef(0)

  useEffect(() => saveSettings(settings), [settings])
  useEffect(
    () => () => {
      loadId.current++ // abandon any load still in flight
      imageRef.current?.dispose()
    },
    [],
  )

  // Progress survives edits to length/crust (cuts just move); a new cut count restarts it.
  const patch = (p: Partial<SliceSettings>) => {
    if (effectiveSlices({ ...settings, ...p }) !== effectiveSlices(settings)) setDone(0)
    setSettings({ ...settings, ...p })
  }

  async function load(source: File | string) {
    const id = ++loadId.current
    setBusy(true)
    setError(null)
    try {
      const img = await loadLoafImage(source)
      if (id !== loadId.current) return img.dispose()
      imageRef.current?.dispose()
      imageRef.current = img
      const found = detectLoaf(img.pixels)
      setImage(img)
      setDone(0)
      if (found) {
        setLoaf({
          start: found.start,
          end: found.end,
          halfWidth: Math.max(found.widthPx / 2, 4),
        })
        setStatus(found.clipped ? 'clipped' : 'detected')
      } else {
        setLoaf(defaultGeometry(img.width, img.height))
        setStatus('manual')
      }
    } catch (e) {
      if (id === loadId.current) setError(e instanceof Error ? e.message : 'Could not load that photo')
    } finally {
      if (id === loadId.current) setBusy(false)
    }
  }

  function sliceAnother() {
    imageRef.current?.dispose()
    imageRef.current = null
    setImage(null)
    setLoaf(null)
    setDone(0)
  }

  const slices = effectiveSlices(settings)
  const cuts = cutCount(slices)
  const thickness = sliceThicknessCm(settings.lengthCm, slices, settings.endCrustCm)
  const progress = Math.min(done, cuts)
  const finished = progress >= cuts
  const idea = lunchIdea(slices)

  const next = () => {
    if (finished) return
    navigator.vibrate?.(15)
    setDone(progress + 1)
  }

  const step = (delta: number) =>
    settings.mode === 'equal'
      ? patch({ slices: Math.min(MAX_SLICES, Math.max(MIN_SLICES, settings.slices + delta)) })
      : patch({
          thicknessCm: Math.min(
            MAX_THICKNESS_CM,
            Math.max(MIN_THICKNESS_CM, Math.round((settings.thicknessCm - delta * 0.5) * 10) / 10),
          ),
        })

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (f) void load(f)
  }

  const pillText =
    status === 'detected' ? `Loaf locked · ${fmt(settings.lengthCm)} cm`
      : status === 'clipped' ? `Loaf runs off-frame · ${fmt(settings.lengthCm)} cm`
        : `Drag the ends to the loaf · ${fmt(settings.lengthCm)} cm`

  return (
    <main className="slice-page" data-testid="slice-page">
      <div className="slice-top">
        <Link to="/" className="slice-close" aria-label="Close">✕</Link>
        {image && (
          <div className="slice-pill" data-testid="loaf-status">
            <span className={`slice-pill__dot${status === 'detected' ? '' : ' slice-pill__dot--warn'}`} />
            {pillText}
          </div>
        )}
      </div>

      {!image && (
        <div className="slice-empty">
          <h1>Slice your baguette</h1>
          <p>Photograph your loaf and get glowing cut guides.</p>
          {busy && <p role="status">Reading photo…</p>}
          {error && <p role="alert">{error}</p>}
          <Sources onPick={pick} onSample={() => void load(SAMPLE_URL)} />
        </div>
      )}

      {image && loaf && (
        <>
          <p className={`slice-tip${status === 'detected' ? '' : ' slice-tip--warn'}`}>
            {status === 'detected' ? (
              <>Line the knife up with the <strong>glowing guide</strong>. Keep your other hand behind the next line. Tap the photo for the next cut.</>
            ) : status === 'clipped' ? (
              <>Part of the loaf is out of frame. Drag the two <strong>amber handles</strong> to the ends of the loaf you can see, and set its length under Adjust.</>
            ) : (
              <>We couldn&apos;t find the loaf, or you&apos;ve adjusted it. Drag the two <strong>amber handles</strong> to either end.</>
            )}
          </p>
          <div
            className="slice-stage"
            style={{
              aspectRatio: `${image.width} / ${image.height}`,
              width: `min(100%, calc(46vh * ${image.width / image.height}))`,
            }}
          >
            <img src={image.url} alt="Your baguette" draggable={false} onClick={next} />
            <SliceOverlay
              width={image.width}
              height={image.height}
              loaf={loaf}
              lengthCm={settings.lengthCm}
              slices={slices}
              endCrustCm={settings.endCrustCm}
              currentCut={progress}
              onChange={(l) => {
                setLoaf(l)
                if (status === 'detected') setStatus('manual')
              }}
            />
          </div>

          <section className="slice-panel" aria-label="Slice controls">
            <div className="slice-row">
              <div>
                <div className="slice-label">Slices</div>
                <div className="slice-count" data-testid="slice-count">{slices}</div>
              </div>
              <div className="stepper">
                <button
                  aria-label="Fewer slices"
                  onClick={() => step(-1)}
                  disabled={settings.mode === 'equal' && settings.slices <= MIN_SLICES}
                >−</button>
                <button
                  className="plus"
                  aria-label="More slices"
                  onClick={() => step(1)}
                  disabled={settings.mode === 'equal' && settings.slices >= MAX_SLICES}
                >+</button>
              </div>
            </div>
            <div className="slice-stats">
              <div className="slice-stat"><span>Thickness</span><b data-testid="thickness">{settings.mode === 'thickness' ? '≈ ' : ''}{fmt(thickness)} cm</b></div>
              <div className="slice-stat"><span>Progress</span><b data-testid="progress">{progress} of {cuts} cuts</b></div>
              <div className="slice-stat"><span>Lunch idea</span><b>{idea}</b></div>
            </div>
            <details className="slice-adjust">
              <summary>Adjust</summary>
              <div className="slice-panel">
                <div className="slice-seg" role="group" aria-label="Slicing mode">
                  <button aria-pressed={settings.mode === 'equal'} onClick={() => patch({ mode: 'equal' })}>
                    Equal slices
                  </button>
                  <button aria-pressed={settings.mode === 'thickness'} onClick={() => patch({ mode: 'thickness' })}>
                    Target thickness
                  </button>
                </div>
                <div className="slice-opts">
                  <NumberField label="Loaf length (cm)" value={settings.lengthCm}
                    min={MIN_LENGTH_CM} max={MAX_LENGTH_CM} onCommit={(v) => patch({ lengthCm: v })} />
                  <NumberField label="End crust to skip (cm)" value={settings.endCrustCm}
                    min={0} max={MAX_CRUST_CM} onCommit={(v) => patch({ endCrustCm: v })} />
                  {settings.mode === 'thickness' && (
                    <NumberField label="Target thickness (cm)" value={settings.thicknessCm}
                      min={MIN_THICKNESS_CM} max={MAX_THICKNESS_CM} onCommit={(v) => patch({ thicknessCm: v })} />
                  )}
                </div>
                <Sources onPick={pick} onSample={() => void load(SAMPLE_URL)} />
              </div>
            </details>
          </section>

          <div className="slice-bar">
            {finished ? (
              <div className="slice-done" data-testid="slice-done">
                <b>All {slices} slices cut. Enjoy!</b>
                <span>Lunch idea: {idea}</span>
                <button className="btn" onClick={sliceAnother}>Slice another</button>
                <Link className="btn btn--ghost" to="/basket">Back to Basket</Link>
                <button className="btn btn--ghost" onClick={() => setDone(Math.max(0, progress - 1))}>Undo last cut</button>
              </div>
            ) : (
              <>
                <div className="slice-bar__progress">
                  <span>Cut {progress + 1} of {cuts}</span>
                  <span>{fmt(thickness)} cm slices</span>
                </div>
                <div className="slice-nav">
                  <button className="btn btn--ghost" onClick={() => setDone(Math.max(0, progress - 1))} disabled={progress === 0}>
                    Back
                  </button>
                  <button className="btn" onClick={next}>
                    {`Cut ${progress + 1} done, next`}
                  </button>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </main>
  )
}
