import { useEffect, useRef, useState, type FormEvent } from 'react'
import { BookOpen, Download, PencilLine, Plus, Trash2, X } from 'lucide-react'
import { topics } from './content'
import { PrintButton } from './ui'

export type Stance = 'Supports' | 'Challenges' | 'Neutral'
export interface EvidenceDraft {
  topicId: string
  source: string
  url?: string
  detail: string
  paraphrase: string
  thinking: string
  stance: Stance
}
export interface Evidence extends EvidenceDraft {
  id: string
}

export function makeDraft(topicId = '', source = '', detail = '', url?: string): EvidenceDraft {
  return { topicId, source, url, detail, paraphrase: '', thinking: '', stance: 'Neutral' }
}

export function Notebook({ notes, startingDraft, topicId, failed, onClose, onSave, onDelete }: {
  notes: Evidence[]
  startingDraft: EvidenceDraft | null
  topicId?: string
  failed: boolean
  onClose: () => void
  onSave: (note: Evidence) => void
  onDelete: (id: string) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState<EvidenceDraft | Evidence | null>(startingDraft)
  const [filter, setFilter] = useState('All notes')
  const [topicFilter, setTopicFilter] = useState('')
  const [removing, setRemoving] = useState('')
  const shown = notes.filter(note => (filter === 'All notes' || filter === note.stance) && (!topicFilter || topicFilter === note.topicId))

  useEffect(() => {
    const element = dialog.current
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null
    element?.showModal()
    return () => {
      element?.close()
      trigger?.focus()
    }
  }, [])

  function save(event: FormEvent) {
    event.preventDefault()
    if (!draft || !draft.source.trim() || !draft.detail.trim()) return
    onSave({ ...draft, id: 'id' in draft ? draft.id : crypto.randomUUID(), source: draft.source.trim(), detail: draft.detail.trim() })
    setDraft(null)
    setFilter('All notes')
    setTopicFilter('')
  }

  function exportNotes() {
    const body = shown.map(note => [
      topics.find(topic => topic.id === note.topicId)?.title,
      `${note.stance} · ${note.source}`,
      note.url,
      note.detail,
      note.paraphrase && `In my own words: ${note.paraphrase}`,
      note.thinking && `Why it matters: ${note.thinking}`,
    ].filter(Boolean).join('\n')).join('\n\n')
    const url = URL.createObjectURL(new Blob([`Explore & Argue | My evidence notebook\n\n${body}\n`], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'explore-and-argue-evidence.txt'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <dialog className="notebook" aria-labelledby="notebook-title" ref={dialog} onCancel={onClose}>
    <div className="notebook-head">
      <BookOpen size={25} aria-hidden="true" />
      <h2 id="notebook-title">My evidence notebook</h2>
      <button type="button" className="icon-button screen-only" onClick={onClose} aria-label="Close notebook"><X size={23} /></button>
    </div>
    <div className="notebook-content">
      <p className="muted screen-only" role="status">{failed ? 'Saving is unavailable in this browser. Export your notes before you leave.' : 'Your notes are saved in this browser.'}</p>
      {draft ? <form className="stack screen-only" onSubmit={save}>
        <h3>{'id' in draft ? 'Edit note' : 'Add an evidence note'}</h3>
        <label className="field"><span>Topic</span><select value={draft.topicId} onChange={e => setDraft({ ...draft, topicId: e.target.value })}>
          <option value="">General note</option>{topics.filter(topic => topic.status === 'ready').map(topic => <option value={topic.id} key={topic.id}>{topic.title}</option>)}
        </select></label>
        <label className="field"><span>Source</span><input required value={draft.source} onChange={e => setDraft({ ...draft, source: e.target.value, url: undefined })} /></label>
        {draft.url && <a href={draft.url} target="_blank" rel="noreferrer">Open original source</a>}
        <label className="field"><span>Detail from the source</span><textarea required value={draft.detail} onChange={e => setDraft({ ...draft, detail: e.target.value })} /></label>
        <label className="field"><span>In my own words</span><textarea value={draft.paraphrase} onChange={e => setDraft({ ...draft, paraphrase: e.target.value })} /></label>
        <label className="field"><span>Why it matters</span><textarea value={draft.thinking} onChange={e => setDraft({ ...draft, thinking: e.target.value })} /></label>
        <label className="field"><span>How it relates to my claim</span><select value={draft.stance} onChange={e => setDraft({ ...draft, stance: e.target.value as Stance })}>
          <option>Neutral</option><option>Supports</option><option>Challenges</option>
        </select></label>
        <div className="controls"><button className="button primary" type="submit">Save note</button><button className="button quiet" type="button" onClick={() => setDraft(null)}>Cancel</button></div>
      </form> : <>
        <div className="controls screen-only">
          <button className="button primary" onClick={() => setDraft(makeDraft(topicId))}><Plus size={17} />Add a note</button>
          {shown.length > 0 && <><button className="button quiet" onClick={exportNotes}><Download size={17} />Export notes</button><PrintButton /></>}
        </div>
        {notes.length > 0 && <div className="controls note-filters screen-only">
          <label className="field"><span>Filter by relationship</span><select value={filter} onChange={e => setFilter(e.target.value)}><option>All notes</option><option>Supports</option><option>Challenges</option><option>Neutral</option></select></label>
          <label className="field"><span>Filter by topic</span><select value={topicFilter} onChange={e => setTopicFilter(e.target.value)}><option value="">All topics</option>{topics.filter(topic => topic.status === 'ready').map(topic => <option value={topic.id} key={topic.id}>{topic.title}</option>)}</select></label>
        </div>}
        {shown.length === 0 && <p className="empty">{notes.length ? 'No notes match these filters.' : 'Save a detail as you read, or add your own evidence note to get started.'}</p>}
        <div className="stack">
          {shown.map(note => <article className="note-card" key={note.id}>
            <span className="pill">{note.stance}</span>
            <h3>{note.source}</h3>
            {note.url && <a href={note.url} target="_blank" rel="noreferrer">Open original source</a>}
            <p>{note.detail}</p>
            {note.paraphrase && <p><strong>In my own words</strong><br />{note.paraphrase}</p>}
            {note.thinking && <p><strong>Why it matters</strong><br />{note.thinking}</p>}
            {removing === note.id ? <div className="controls screen-only"><p>Remove this note?</p><button className="button quiet" onClick={() => { onDelete(note.id); setRemoving('') }}>Remove</button><button className="button quiet" onClick={() => setRemoving('')}>Keep note</button></div> :
              <div className="controls screen-only">
                <button className="button quiet" onClick={() => setDraft(note)}><PencilLine size={16} />Edit</button>
                <button className="button quiet" onClick={() => setRemoving(note.id)}><Trash2 size={16} />Remove</button>
              </div>}
          </article>)}
        </div>
      </>}
    </div>
  </dialog>
}
