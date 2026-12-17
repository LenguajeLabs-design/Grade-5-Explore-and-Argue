import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, Compass, Globe2, NotebookPen } from 'lucide-react'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource-variable/fraunces'
import { imageUrl, languages, sections, sectionLabels, topics, type Language, type Section } from './content'
import { Notebook, type Evidence, type EvidenceDraft } from './notebook'
import { TopicPage, type Settings } from './topic'
import { useStored } from './ui'
import './styles.css'

const initialSettings: Settings = {
  level: 'emerging', language: 'en', vocabulary: true, bilingual: true, audio: true, frames: true, visuals: true,
}
const filters = ['All topics', ...new Set(topics.map(topic => topic.theme))]

function Library() {
  const [theme, setTheme] = useState('All topics')
  const featured = topics.find(topic => topic.status === 'ready')
  const shown = topics.filter(topic => theme === 'All topics' || topic.theme === theme)
  return <main id="main" className="shell home">
    <section className="hero">
      <div className="hero-copy">
        <span className="hero-label"><span /> The student research library</span>
        <h1>Big questions.<br /><em>Different<br className="hero-break" /> perspectives.</em></h1>
        <p>Read. Explore. Discuss. Support your ideas.</p>
        {featured && <a className="button hero-button" href={`#/topic/${featured.id}/explore`}><Compass size={20} /> Explore the recess question</a>}
      </div>
      {featured && <div className="hero-photo">
        <img src={imageUrl(featured.image)} alt={featured.alt} fetchPriority="high" width="1300" height="867" />
        <span className="photo-label"><span /> In this text set · School life</span>
      </div>}
    </section>
    <section className="library" id="topics" aria-labelledby="library-title">
      <div className="library-title">
        <div><h2 id="library-title">Choose a big question</h2><p>Read, watch, and collect evidence about a question that interests you.</p></div>
        <span className="library-count" aria-live="polite">{shown.length} {shown.length === 1 ? 'topic' : 'topics'}</span>
      </div>
      <div className="filter-bar" aria-label="Filter by category">
        {filters.map(filter => <button key={filter} aria-pressed={theme === filter} onClick={() => setTheme(filter)}>{filter}</button>)}
      </div>
      <div className="topic-grid">
        {shown.map(topic => <article key={topic.id} className={`topic-card theme-${topic.theme.toLowerCase().replaceAll(' ', '-')}`}>
          <div className="topic-card-photo">
            <img src={imageUrl(topic.image)} alt={topic.alt} width="430" height="280" loading="lazy" />
            <span className={topic.status === 'ready' ? 'card-status ready' : 'card-status'}>{topic.status === 'ready' ? 'Ready to explore' : 'Coming soon'}</span>
          </div>
          <div className="topic-card-copy">
            <span className="eyebrow">{topic.theme}</span>
            <h3>{topic.title}</h3>
            <p>{topic.description}</p>
            {topic.status === 'ready' && <a className="button card-link" href={`#/topic/${topic.id}/explore`}><BookOpen size={16} />Open text set</a>}
          </div>
        </article>)}
      </div>
    </section>
  </main>
}

function App() {
  const [route, setRoute] = useState(window.location.hash)
  const [settings, setSettings] = useStored<Settings>('settings', initialSettings)
  const [notes, setNotes, storageFailed] = useStored<Evidence[]>('notes', [])
  const [notebook, setNotebook] = useState<{ draft: EvidenceDraft | null } | null>(null)
  const [, path, topicId, sectionSlug] = route.split('/')
  const topic = path === 'topic' ? topics.find(entry => entry.id === topicId && entry.status === 'ready') : undefined
  const section = sections.includes(sectionSlug as Section) ? sectionSlug as Section : 'explore'
  useEffect(() => {
    const go = () => {
      setRoute(window.location.hash)
      if (window.location.hash === '#main') return
      window.scrollTo(0, 0)
      requestAnimationFrame(() => document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true }))
    }
    window.addEventListener('hashchange', go)
    return () => window.removeEventListener('hashchange', go)
  }, [])

  useEffect(() => {
    document.title = topic ? `${sectionLabels[section]} | ${topic.title} | Explore & Argue` : 'Explore & Argue'
    const heading = document.querySelector<HTMLElement>('main h1')
    if (heading) heading.tabIndex = -1
  }, [topic, section])

  return <>
    <a className="skip-link" href="#main" onClick={event => {
      event.preventDefault()
      document.querySelector<HTMLElement>('main h1')?.focus()
    }}>Skip to content</a>
    <header className="site-header screen-only">
      <div className="shell header-inner">
        <a className="brand" href="#/" aria-label="Explore and Argue home"><span className="brand-icon"><BookOpen size={23} strokeWidth={2.2} /></span><span>Explore <em>&amp;</em> Argue</span></a>
        <nav aria-label="Main navigation">
          <a className="header-library" href="#/" aria-current={!topic ? 'page' : undefined}>Topic library</a>
        </nav>
        <div className="header-tools">
          <label className="language-select">
            <Globe2 size={18} aria-hidden="true" />
            <select aria-label="Companion language" value={settings.language} onChange={e => setSettings({ ...settings, language: e.target.value as Language, bilingual: true })}>
              {Object.entries(languages).map(([value, name]) => <option value={value} lang={value} key={value}>{name}</option>)}
            </select>
          </label>
          <button className="button notebook-button" aria-label={notes.length ? `My notebook, ${notes.length} saved notes` : 'My notebook'}
            onClick={() => setNotebook({ draft: null })}><NotebookPen size={19} /><span><span className="notebook-prefix">My </span>notebook</span>{notes.length > 0 && <span className="count" aria-hidden="true">{notes.length}</span>}</button>
        </div>
      </div>
    </header>
    {topic ? <TopicPage key={topic.id} topic={topic} section={section} settings={settings} setSettings={setSettings}
      save={draft => setNotebook({ draft })} /> : <Library />}
    <footer className="site-footer screen-only"><div className="shell">
      <a href="#/" className="brand"><span className="brand-icon"><BookOpen size={20} /></span>Explore &amp; Argue</a>
      <span>Read. Explore. Discuss. Support your ideas.</span>
    </div></footer>
    {notebook && <Notebook startingDraft={notebook.draft} notes={notes} topicId={topic?.id} failed={storageFailed}
      onClose={() => setNotebook(null)}
      onSave={note => setNotes(current => current.some(entry => entry.id === note.id) ? current.map(entry => entry.id === note.id ? note : entry) : [note, ...current])}
      onDelete={id => setNotes(current => current.filter(entry => entry.id !== id))} />}
  </>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
