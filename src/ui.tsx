import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { BookmarkPlus, Check, ExternalLink, Printer, Volume2, VolumeX } from 'lucide-react'
import type { Activity, Resource, Source } from './content'

export function useStored<T>(key: string, fallback: T) {
  const fullKey = `explore-and-argue:${key}`
  const [state, setState] = useState<T>(() => {
    try {
      const value = localStorage.getItem(fullKey)
      return value ? JSON.parse(value) as T : fallback
    } catch {
      return fallback
    }
  })
  const [storageFailed, setStorageFailed] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(fullKey, JSON.stringify(state))
    } catch {
      setStorageFailed(true)
    }
  }, [fullKey, state])
  return [state, setState, storageFailed] as const
}

export function PrintButton({ children = 'Print' }: { children?: ReactNode }) {
  return <button className="button quiet screen-only" onClick={() => window.print()}><Printer size={17} />{children}</button>
}

let currentSpeech: SpeechSynthesisUtterance | undefined

export function SpeakButton({ text, lang = 'en', label = 'Listen' }: { text: string; lang?: string; label?: string }) {
  const [playing, setPlaying] = useState(false)
  const [failure, setFailure] = useState('')
  const ownedSpeech = useRef<SpeechSynthesisUtterance | undefined>(undefined)
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window
  useEffect(() => {
    if (!supported) return
    const stop = () => setPlaying(false)
    window.addEventListener('explore-stop-audio', stop)
    return () => {
      window.removeEventListener('explore-stop-audio', stop)
      if (currentSpeech && currentSpeech === ownedSpeech.current) {
        currentSpeech = undefined
        window.speechSynthesis.cancel()
      }
    }
  }, [supported])
  if (!supported) return <span className="muted screen-only">Read-aloud is unavailable on this browser.</span>

  function toggle() {
    window.speechSynthesis.cancel()
    window.dispatchEvent(new Event('explore-stop-audio'))
    if (playing) {
      currentSpeech = undefined
      return
    }
    setFailure('')
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = lang
    utterance.rate = 0.87
    const wantedVoice = window.speechSynthesis.getVoices().find(voice => voice.lang.toLowerCase().startsWith(lang.toLowerCase()))
    if (wantedVoice) utterance.voice = wantedVoice
    utterance.onend = () => {
      if (currentSpeech === utterance) currentSpeech = undefined
      setPlaying(false)
    }
    utterance.onerror = event => {
      if (currentSpeech === utterance) currentSpeech = undefined
      setPlaying(false)
      if (!['interrupted', 'canceled'].includes(event.error)) setFailure('Read-aloud is unavailable on this device. You can still read the text on screen.')
    }
    ownedSpeech.current = currentSpeech = utterance
    setPlaying(true)
    window.speechSynthesis.speak(utterance)
  }

  return <div className="speech screen-only">
    <button className="button quiet" onClick={toggle} aria-pressed={playing}>
      {playing ? <VolumeX size={18} /> : <Volume2 size={18} />}{playing ? 'Stop audio' : label}
    </button>
    {failure && <p role="status" className="muted">{failure}</p>}
  </div>
}

export function ResourceHeading({ resource }: { resource: Resource }) {
  return <header className="resource-heading">
    <span className="eyebrow">{resource.classification}</span>
    <h2>{resource.title}</h2>
  </header>
}

export function SourceDetails({ sources, showExcerpt = false }: { sources: Source[]; showExcerpt?: boolean }) {
  return <ul className={showExcerpt ? 'source-list expanded' : 'source-list'}>
    {sources.map(source => <li key={source.url}>
      <strong>{source.name}</strong>{source.date && <span className="muted"> · {source.date}</span>}
      <a className="source-link" href={source.url} target="_blank" rel="noreferrer">{source.title}<ExternalLink size={14} aria-label="opens in a new tab" /></a>
      {showExcerpt && source.description && <p>{source.description}</p>}
      {showExcerpt && source.excerpt && <blockquote>“{source.excerpt}”</blockquote>}
    </li>)}
  </ul>
}

export function Question({ activity }: { activity: Activity }) {
  const [answer, setAnswer] = useState<number | undefined>()
  const [result, setResult] = useState<number | undefined>()
  const name = useId()
  if (!activity.choices) return <p>{activity.prompt}</p>
  return <fieldset className="question">
    <legend>{activity.prompt}</legend>
    {activity.choices.map((choice, i) => <label key={choice} className="choice">
      <input type="radio" name={name} checked={answer === i} onChange={() => { setAnswer(i); setResult(undefined) }} />{choice}
    </label>)}
    <button className="button quiet" disabled={answer === undefined} onClick={() => setResult(answer)}>Check answer</button>
    {result !== undefined && <p role="status" className="feedback">
      {result === activity.correct ? <><Check size={17} /> Correct.</> : <>Try again. {activity.feedback}</>}
    </p>}
  </fieldset>
}

export function SaveButton({ onClick, children = 'Save evidence' }: { onClick: () => void; children?: ReactNode }) {
  return <button className="button quiet screen-only" onMouseDown={event => {
    if (window.getSelection()?.toString().trim()) event.preventDefault()
  }} onClick={onClick}><BookmarkPlus size={17} />{children}</button>
}

export function SavedField({ storageKey, label, hint }: { storageKey: string; label: string; hint?: string }) {
  const [value, setValue, failed] = useStored(storageKey, '')
  return <label className="field">
    <span>{label}</span>
    {hint && <small>{hint}</small>}
    <textarea rows={label === 'Write your paragraph' ? 7 : 3} value={value} onChange={event => setValue(event.target.value)} />
    <span className="print-only printed-field">{value || '________________________________________________'}</span>
    {failed && <small role="status">This browser could not save your work.</small>}
  </label>
}
