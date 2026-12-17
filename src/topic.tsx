import { Fragment, useState } from 'react'
import {
  AudioLines, BookOpen, ChartNoAxesColumnIncreasing, Clock3, Compass, Eye, Flag,
  Lightbulb, MessageCircle, PencilLine, Play, Search, Sun, Target, Type, Video,
} from 'lucide-react'
import { imageUrl, languages, levels, resourcesFor, sectionLabels, sections, type Language, type Resource, type Section, type Support, type Topic, type Word } from './content'
import { makeDraft, type EvidenceDraft } from './notebook'
import { PrintButton, Question, ResourceHeading, SaveButton, SavedField, SourceDetails, SpeakButton, useStored } from './ui'

export interface Settings {
  level: Support
  language: Language
  vocabulary: boolean
  bilingual: boolean
  audio: boolean
  frames: boolean
  visuals: boolean
}

type Save = (draft: EvidenceDraft) => void
const sectionIcons = {
  explore: Compass, vocabulary: Type, read: BookOpen, watch: Video,
  investigate: Search, discuss: MessageCircle, write: PencilLine,
}
const wordIcons = { sun: Sun, target: Target, flag: Flag, light: Lightbulb, search: Search, eye: Eye, clock: Clock3, chart: ChartNoAxesColumnIncreasing }
const options = ['Longer recess', 'Keep it the same', 'I’m unsure']

function Position({ topicId, initial }: { topicId: string; initial: boolean }) {
  const [answer, setAnswer] = useStored(`${topicId}:${initial ? 'first' : 'second'}-position`, '')
  return <fieldset className="panel poll">
    <legend>{initial ? 'What do you think right now?' : 'Where do you stand now?'}</legend>
    <div className="controls">
      {options.map(option => <label className={answer === option ? 'vote picked' : 'vote'} key={option}>
        <input type="radio" name={initial ? 'initial-position' : 'revised-position'} checked={answer === option} onChange={() => setAnswer(option)} />{option}
      </label>)}
    </div>
  </fieldset>
}

function Glossary({ resource, settings }: { resource: Resource; settings: Settings }) {
  const words = resource.words ?? []
  const [reveal, setReveal] = useState(false)
  const [index, setIndex] = useState(0)
  const word = words[index]
  const choices = words.length >= 3
    ? [word.word, words[(index + 1) % words.length].word, words[(index + 2) % words.length].word].sort((a, b) => a.localeCompare(b))
    : []
  return <>
    <section className="panel">
      <div className="section-title"><ResourceHeading resource={resource} /><PrintButton>Print word bank</PrintButton></div>
      <div className="word-grid">{words.map(entry => {
        const Icon = wordIcons[entry.icon as keyof typeof wordIcons] ?? Type
        return <article className="word-card" key={entry.word}>
          <span className="word-icon"><Icon size={22} aria-hidden="true" /></span>
          <h3>{entry.word}</h3>
          {settings.language !== 'en' && settings.bilingual && <strong lang={settings.language}>{entry.translations[settings.language]}</strong>}
          <p>{entry.definition}</p>
          <p className="muted"><em>{entry.example}</em></p>
          {settings.audio && <SpeakButton text={entry.word} label="Hear word" />}
        </article>
      })}</div>
    </section>
    {choices.length > 0 && <section className="panel tinted screen-only">
      <h2>Practice remembering</h2>
      <Question key={word.word} activity={{
        prompt: word.definition,
        choices,
        correct: choices.indexOf(word.word),
        feedback: 'Find the card with this meaning and try again.',
      }} />
      <div className="controls"><button className="button quiet" aria-expanded={reveal} onClick={() => setReveal(!reveal)}>{reveal ? 'Hide word' : 'Reveal word'}</button>
        <button className="button primary" onClick={() => { setIndex((index + 1) % words.length); setReveal(false) }}>Next word</button></div>
      {reveal && <p role="status"><strong>{word.word}</strong> · {word.example}</p>}
    </section>}
  </>
}

function Article({ resource, words, settings, save }: { resource: Resource; words: Word[]; settings: Settings; save: Save }) {
  const paragraphs = resource.readings?.[settings.level] ?? []
  const [activeWord, setActiveWord] = useState<Word | null>(null)
  const source = resource.sources?.[0]
  const language = settings.language
  const companion = language !== 'en' && settings.bilingual ? resource.companions?.[language]?.[settings.level] : ''
  const matched = words.filter(word => resource.vocabulary?.includes(word.word))
  const matcher = matched.length ? new RegExp(`(\\b(?:${matched.map(word => word.word).join('|')})\\b)`, 'gi') : null

  function saveDetail(paragraph: string, element: HTMLElement) {
    const selection = window.getSelection()
    const selected = selection?.anchorNode && selection.focusNode &&
      element.contains(selection.anchorNode) && element.contains(selection.focusNode)
      ? selection.toString().trim() : ''
    const name = source ? `${resource.title} (adapted from ${source.name})` : resource.title
    save(makeDraft(resource.topicId, name, selected || paragraph, source?.url))
  }

  return <section className="panel article">
    <div className="section-title">
      <ResourceHeading resource={resource} />
      <div className="controls">
        {settings.audio && <SpeakButton key={settings.level} text={paragraphs.join(' ')} label="Read aloud" />}
        <PrintButton>Print reading section</PrintButton>
      </div>
    </div>
    <div className={companion ? 'reading-columns' : ''}>
      <div className="reading-body">
        {paragraphs.map((paragraph, i) => <div className="reading-chunk" key={paragraph}>
          <p>{settings.vocabulary && matcher ? paragraph.split(matcher).map((part, j) => {
            const entry = matched.find(word => word.word === part.toLowerCase())
            return entry ? <button key={j} className="vocab-word" onClick={() => setActiveWord(entry)} aria-controls={`${resource.id}-definition`}>{part}</button> : <Fragment key={j}>{part}</Fragment>
          }) : paragraph}</p>
          <span id={`${resource.id}-paragraph-${i}`} hidden>{paragraph}</span>
          <SaveButton onClick={() => {
            const chunk = document.getElementById(`${resource.id}-paragraph-${i}`)?.parentElement
            if (chunk) saveDetail(paragraph, chunk)
          }} />
        </div>)}
        <div id={`${resource.id}-definition`} role="status">
          {settings.vocabulary && activeWord && <aside className="definition">
            <strong>{activeWord.word}</strong><p>{activeWord.definition}</p>
            {language !== 'en' && settings.bilingual && <p lang={language}>{activeWord.translations[language]}</p>}
            <button className="button quiet" onClick={() => setActiveWord(null)}>Close word help</button>
          </aside>}
        </div>
      </div>
      {companion && <aside className="companion" lang={language}>
        <h3><span lang="en">Companion summary</span> · {languages[language]}</h3>
        <p>{companion}</p>
        {settings.audio && <SpeakButton key={`${language}-${settings.level}`} lang={language} text={companion} />}
      </aside>}
    </div>
    {!!resource.sources?.length && <SourceDetails sources={resource.sources} />}
    {!!resource.activities?.length && <div className="question-zone"><h3>Check your understanding</h3>
      {resource.activities.map(activity => <Question key={activity.prompt} activity={activity} />)}
    </div>}
  </section>
}

function Survey({ resource, save }: { resource: Resource; save: Save }) {
  const [counts, setCounts] = useStored(`${resource.topicId}:survey`, [0, 0, 0])
  const total = counts.reduce((sum, count) => sum + count, 0)
  const summary = options.map((option, i) => `${option}: ${counts[i]}`).join(', ')
  return <section className="panel">
    <ResourceHeading resource={resource} />
    <p>{resource.activities?.[0]?.prompt}</p>
    <div className="survey-grid">{options.map((option, i) => <label className="field" key={option}>
      <span>{option}</span><input type="number" min="0" max="9999" step="1" value={counts[i] || ''} placeholder="0"
        onChange={event => {
          const n = Math.min(9999, Math.max(0, Math.floor(Number(event.target.value) || 0)))
          setCounts(values => values.map((value, j) => j === i ? n : value))
        }} />
    </label>)}</div>
    {total > 0 ? <div className="chart" role="img" aria-label={`Your class survey. ${summary}. ${total} responses.`}>
      {options.map((option, i) => <div className="bar-row" key={option}>
        <span>{option}</span><div className="bar-track"><span style={{ width: `${100 * counts[i] / total}%` }} /></div><strong>{counts[i]}</strong>
      </div>)}
      <p>{total} {total === 1 ? 'response' : 'responses'}</p>
    </div> : <p className="empty">Enter your class totals to see the graph.</p>}
    <p>{resource.activities?.[1]?.prompt}</p>
    {total > 0 && <SaveButton onClick={() => save(makeDraft(resource.topicId, resource.title, `${summary}. Total responses: ${total}.`))} />}
  </section>
}

function ResourceView({ resource, settings, words, save }: { resource: Resource; settings: Settings; words: Word[]; save: Save }) {
  switch (resource.type) {
    case 'picture':
      return <section className="panel picture-panel">
        <div>
          <ResourceHeading resource={resource} />
          <ol className="notice-list">{resource.activities?.map(activity => <li key={activity.prompt}>{activity.prompt}</li>)}</ol>
          {settings.frames && <p className="frame">I notice __. I think __ because __. I wonder __.</p>}
          <Position topicId={resource.topicId} initial />
        </div>
        {settings.visuals && resource.image && <figure><img src={imageUrl(resource.image)} alt={resource.alt ?? ''} /><figcaption>{resource.caption}</figcaption></figure>}
      </section>
    case 'glossary':
      return <Glossary resource={resource} settings={settings} />
    case 'article':
      return <Article resource={resource} words={words} settings={settings} save={save} />
    case 'sources':
      return <section className="panel"><ResourceHeading resource={resource} />
        <SourceDetails sources={resource.sources ?? []} showExcerpt />
        <div className="controls">{resource.sources?.filter(source => source.excerpt).map(source => <SaveButton key={source.url}
          onClick={() => save(makeDraft(resource.topicId, source.name, source.excerpt ?? '', source.url))}>Save excerpt from {source.name}</SaveButton>)}</div>
      </section>
    case 'videos':
      return <section className="panel">
        <ResourceHeading resource={resource} />
        <div className="video-grid">{resource.videos?.map(video => <article className="video-card" key={video.url}>
          <span className="word-icon"><Play size={23} aria-hidden="true" /></span>
          <h3>{video.title}</h3>
          <p className="muted">{video.name} · {video.date}</p><p>{video.summary}</p>
          <a className="button primary" href={video.url} target="_blank" rel="noreferrer"><Play size={15} />Watch at source</a>
          {video.transcriptUrl && <p><a href={video.transcriptUrl} target="_blank" rel="noreferrer">Transcript on the publisher’s page</a></p>}
          <dl className="watch-prompts">
            <div><dt>Before</dt><dd>{video.before}</dd></div><div><dt>During</dt><dd>{video.during}</dd></div><div><dt>After</dt><dd>{video.after}</dd></div>
          </dl>
          <SavedField storageKey={`${resource.id}:${video.url}`} label="One detail I heard or saw" />
        </article>)}</div>
      </section>
    case 'study': {
      const source = resource.sources?.[0]
      return <section className="panel">
        <ResourceHeading resource={resource} />
        <p>{resource.content?.[0]}</p>
        <div className="study-graphic" role="img" aria-label={resource.segments?.map(segment => `${segment.text}% ${segment.label}`).join(', ')}>
          <div className="study-bar" aria-hidden="true">{resource.segments?.map(segment => <span key={segment.label} style={{ flex: Number(segment.text) }}>{segment.text}%</span>)}</div>
          <div className="study-key" aria-hidden="true">{resource.segments?.map(segment => <span key={segment.label}>{segment.label}</span>)}</div>
        </div>
        <p>{resource.content?.[1]}</p>
        {resource.sources && <SourceDetails sources={resource.sources} />}
        <SavedField storageKey={`${resource.id}:method`} label="Think like a researcher" hint={resource.activities?.[0]?.prompt} />
        {resource.content?.[1] && <SaveButton onClick={() => save(makeDraft(resource.topicId, source?.name ?? resource.title, resource.content?.[1] ?? '', source?.url))} />}
      </section>
    }
    case 'survey':
      return <Survey resource={resource} save={save} />
    case 'perspectives':
      return <section className="panel">
        <ResourceHeading resource={resource} />
        <div className="perspective-grid">{resource.perspectives?.map(card => <article key={card.role}>
          <h3>{card.role}</h3><p>“{card.text}”</p>
          {settings.audio && <SpeakButton text={card.text} />}
        </article>)}</div>
        <h3>Talk with a partner</h3>
        <ol className="notice-list"><li>Pick one role. Explain what matters to that person.</li><li>Ask your partner to respond from a different role and name a source.</li><li>Compare what the two roles would change about recess.</li></ol>
        {settings.frames && <div className="frame"><p><strong>Start</strong> · The __ wants __ because __.</p><p><strong>Build</strong> · I see why __. Source __ also says __.</p><p><strong>Extend</strong> · From __’s perspective, __. Evidence that might change their view is __.</p></div>}
        <Position topicId={resource.topicId} initial={false} />
        <SavedField storageKey={`${resource.id}:reconsider`} label="What changed or stayed the same in your thinking?" hint={settings.frames ? 'At first I thought __. After reading or talking, I think __ because __.' : undefined} />
      </section>
    case 'mentor':
      return <section className="panel">
        <ResourceHeading resource={resource} />
        <div className="mentor">{resource.segments?.map((segment, i) => <div key={segment.label} className={`mentor-segment tone-${i}`}><strong>{segment.label}</strong><p>{segment.text}</p></div>)}</div>
        {resource.sources && <SourceDetails sources={resource.sources} />}
        <SavedField storageKey={`${resource.id}:expand`} label="Because, but, so" hint={resource.activities?.[0]?.prompt} />
        <SavedField storageKey={`${resource.id}:add`} label="Expand a sentence" hint={resource.activities?.[1]?.prompt} />
      </section>
    case 'organizer':
      return <section className="panel">
        <div className="section-title"><ResourceHeading resource={resource} /><PrintButton>Print writing pages</PrintButton></div>
        <div className="stack">{resource.fields?.map(field => <SavedField key={field.label} storageKey={`${resource.id}:${field.label}`} label={field.label} hint={settings.frames ? field.hint : undefined} />)}</div>
        <Checklist resource={resource} />
      </section>
    default:
      return <section className="panel"><ResourceHeading resource={resource} />{resource.content?.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</section>
  }
}

function Checklist({ resource }: { resource: Resource }) {
  const [checked, setChecked] = useStored<string[]>(`${resource.id}:checklist`, [])
  if (!resource.checklist?.length) return null
  return <fieldset className="question"><legend>Check your paragraph</legend>
    {resource.checklist.map(item => <label className="choice" key={item}>
      <input type="checkbox" checked={checked.includes(item)} onChange={event => setChecked(values => event.target.checked ? [...values, item] : values.filter(value => value !== item))} />{item}
    </label>)}
  </fieldset>
}

export function TopicPage({ topic, section, settings, setSettings, save }: {
  topic: Topic
  section: Section
  settings: Settings
  setSettings: (settings: Settings) => void
  save: Save
}) {
  const resources = resourcesFor(topic.id)
  const words = resources.flatMap(resource => resource.words ?? [])
  const sectionResources = resources.filter(resource => resource.section === section)
  const next = sections[sections.indexOf(section) + 1]
  const href = (name: Section) => `#/topic/${topic.id}/${name}`
  return <main id="main" className="shell topic-page">
    <div className="topic-heading">
      <a className="breadcrumb" href="#/">Topic library</a>
      <span className="pill">{topic.theme}</span>
      <h1>{topic.title}</h1>
      <p>{topic.description}</p>
    </div>
    <nav className="section-nav screen-only" aria-label="Topic sections">
      {sections.map(name => {
        const Icon = sectionIcons[name]
        return <a key={name} href={href(name)} aria-current={section === name ? 'page' : undefined}><Icon size={19} />{sectionLabels[name]}</a>
      })}
    </nav>
    <details className="supports screen-only" open={section === 'read' || undefined}>
      <summary><AudioLines size={17} /> Learning supports</summary>
      <div className="support-inner">
        <label className="field"><span>Reading support</span><select value={settings.level} onChange={e => setSettings({ ...settings, level: e.target.value as Support })}>
          {Object.entries(levels).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select></label>
        <div className="support-checks">
          {([
            ['vocabulary', 'Word help'], ['bilingual', 'Bilingual summaries'], ['audio', 'Read-aloud'],
            ['frames', 'Sentence frames'], ['visuals', 'Picture support'],
          ] as const).map(([key, label]) => <label className="choice" key={key}>
            <input type="checkbox" checked={settings[key]} onChange={event => setSettings({ ...settings, [key]: event.target.checked })} />{label}
          </label>)}
        </div>
      </div>
    </details>
    <div className="topic-flow" key={section}>
      {sectionResources.map(resource => <ResourceView key={resource.id} resource={resource} settings={settings} words={words} save={save} />)}
      {sectionResources.length === 0 && <p className="empty">This section is coming soon.</p>}
      {section === 'read' && <section className="panel">
        <h2>Compare the arguments</h2>
        <SavedField storageKey={`${topic.id}:compare`} label="What does each author want the school to do? How does the evidence they pick shape their argument?"
          hint={settings.frames ? 'Both authors __. The first author uses __ to show __. The second author uses __ to show __.' : undefined} />
      </section>}
    </div>
    {next && <div className="next-section screen-only"><a className="button primary" href={href(next)}>Next: {sectionLabels[next]}</a></div>}
  </main>
}
