import { useRef, useState } from 'react'

interface NumberFieldProps {
  label: string
  value: number
  min: number
  max: number
  onCommit: (v: number) => void
}

/** Number input that keeps the typed text while editing and clamps on blur. */
export function NumberField({ label, value, min, max, onCommit }: NumberFieldProps) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <label>
      {label}
      <input
        type="text"
        inputMode="decimal"
        value={draft ?? String(value)}
        onChange={(e) => {
          setDraft(e.target.value)
          const v = Number(e.target.value.replace(',', '.'))
          if (e.target.value.trim() !== '' && Number.isFinite(v) && v >= min && v <= max) onCommit(v)
        }}
        onBlur={() => {
          if (draft === null) return
          const v = Number(draft.replace(',', '.'))
          if (draft.trim() !== '' && Number.isFinite(v)) onCommit(Math.min(max, Math.max(min, v)))
          setDraft(null)
        }}
      />
    </label>
  )
}

export function Sources({
  onPick, onSample,
}: { onPick: React.ChangeEventHandler<HTMLInputElement>; onSample: () => void }) {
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
