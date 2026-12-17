import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { detectLoaf } from '../domain/loafDetect'
import {
  MAX_SLICES, MIN_SLICES, cutCount, lunchIdea, sliceThicknessCm,
} from '../domain/slicing'
import SliceOverlay, { type LoafGeometry } from '../features/slice/SliceOverlay'
import { loadLoafImage, type LoafImage } from '../features/slice/imageData'
import {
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
  useEffect(() => () => imageRef.current?.dispose(), [])

  const patch = (p: Partial<SliceSettings>) => {
    setSettings((s) => ({ ...s, ...p }))
    setDone(0)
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

  const slices = effectiveSlices(settings)
  const cuts = cutCount(slices)
  const thickness = sliceThicknessCm(settings.lengthCm, slices, settings.endCrustCm)
  const progress = Math.min(done, cuts)
  const finished = progress >= cuts
  const idea = lunchIdea(slices)

  const step = (delta: number) =>
    settings.mode === 'equal'
      ? patch({ slices: Math.min(MAX_SLICES, Math.max(MIN_SLICES, settings.slices + delta)) })
      : patch({ thicknessCm: Math.min(15, Math.max(0.5, Math.round((settings.thicknessCm - delta * 0.5) * 10) / 10)) })

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (f) void load(f)
  }

  const numberField = (key: 'lengthCm' | 'endCrustCm' | 'thicknessCm', min: number, max: number) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const v = e.target.valueAsNumber
      if (Number.isFinite(v) && v >= min && v <= max) patch({ [key]: v })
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
              <>Line the knife up with the <strong>glowing guide</strong>. Keep your other hand behind the next line.</>
            ) : status === 'clipped' ? (
              <>Part of the loaf is out of frame. Drag the two <strong>amber handles</strong> to the ends of the loaf you can see, and set its length below.</>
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
            <img src={image.url} alt="Your baguette" draggable={false} />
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
          <Sources onPick={pick} onSample={() => void load(SAMPLE_URL)} />
          <section className="slice-panel" aria-label="Slice controls">
            <div className="slice-seg" role="group" aria-label="Slicing mode">
              <button aria-pressed={settings.mode === 'equal'} onClick={() => patch({ mode: 'equal' })}>
                Equal slices
              </button>
              <button aria-pressed={settings.mode === 'thickness'} onClick={() => patch({ mode: 'thickness' })}>
                Target thickness
              </button>
            </div>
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
            <div className="slice-opts">
              <label>
                Loaf length (cm)
                <input type="number" inputMode="decimal" min={5} max={100} step={1}
                  value={settings.lengthCm} onChange={numberField('lengthCm', 5, 100)} />
              </label>
              <label>
                End crust to skip (cm)
                <input type="number" inputMode="decimal" min={0} max={5} step={0.5}
                  value={settings.endCrustCm} onChange={numberField('endCrustCm', 0, 5)} />
              </label>
              {settings.mode === 'thickness' && (
                <label>
                  Target thickness (cm)
                  <input type="number" inputMode="decimal" min={0.5} max={15} step={0.5}
                    value={settings.thicknessCm} onChange={numberField('thicknessCm', 0.5, 15)} />
                </label>
              )}
            </div>
            <div className="slice-stats">
              <div className="slice-stat"><span>Thickness</span><b data-testid="thickness">{settings.mode === 'thickness' ? '≈ ' : ''}{fmt(thickness)} cm</b></div>
              <div className="slice-stat"><span>Progress</span><b data-testid="progress">{progress} of {cuts} cuts</b></div>
              <div className="slice-stat"><span>Lunch idea</span><b>{idea}</b></div>
            </div>
            <div className="slice-nav">
              <button className="btn btn--ghost" onClick={() => setDone(Math.max(0, progress - 1))} disabled={progress === 0}>
                Back
              </button>
              <button className="btn" onClick={() => setDone(progress + 1)} disabled={finished}>
                {finished ? 'All cut. Enjoy!' : `Cut ${progress + 1} done, next`}
              </button>
            </div>
          </section>
        </>
      )}
    </main>
  )
}

function Sources({ onPick, onSample }: { onPick: React.ChangeEventHandler<HTMLInputElement>; onSample: () => void }) {
  const cam = useRef<HTMLInputElement>(null)
  const lib = useRef<HTMLInputElement>(null)
  return (
    <div className="slice-sources">
      <button className="btn" onClick={() => cam.current?.click()}>Take photo</button>
      <button className="btn btn--dark" onClick={() => lib.current?.click()}>Upload</button>
      <button className="btn btn--ghost" onClick={onSample}>Use sample baguette</button>
      <input ref={cam} className="slice-file" type="file" accept="image/*" capture="environment" onChange={onPick} data-testid="camera-input" />
      <input ref={lib} className="slice-file" type="file" accept="image/*" onChange={onPick} data-testid="upload-input" />
    </div>
  )
}
