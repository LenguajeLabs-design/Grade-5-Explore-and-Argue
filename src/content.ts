import topicsData from './content/topics.json'

export type Language = 'en' | 'zh-Hans' | 'ko' | 'de'
export type Support = 'entering' | 'emerging' | 'extended'
export type Section = 'explore' | 'vocabulary' | 'read' | 'watch' | 'investigate' | 'discuss' | 'write'
export type Classification =
  | 'Authentic published material'
  | 'Research-informed adaptation'
  | 'Teacher-created material'
  | 'Fictional perspectives'
  | 'Student-generated evidence'
  | 'Generated illustration'

export interface Source {
  name: string
  title: string
  date?: string
  url: string
  excerpt?: string
  description?: string
}

export interface Word {
  word: string
  definition: string
  example: string
  icon: string
  translations: Record<Exclude<Language, 'en'>, string>
}

export interface Activity {
  prompt: string
  choices?: string[]
  correct?: number
  feedback?: string
}

export interface Resource {
  id: string
  topicId: string
  title: string
  type: string
  section: Section
  classification: Classification
  language: Language
  image?: string
  alt?: string
  caption?: string
  content?: string[]
  readings?: Record<Support, string[]>
  companions?: Partial<Record<Exclude<Language, 'en'>, Record<Support, string>>>
  words?: Word[]
  vocabulary?: string[]
  sources?: Source[]
  videos?: Array<Source & { before: string; during: string; after: string; summary: string; transcriptUrl?: string }>
  perspectives?: Array<{ role: string; text: string }>
  activities?: Activity[]
  objectives: string[]
  segments?: Array<{ label: string; text: string }>
  fields?: Array<{ label: string; hint: string }>
  checklist?: string[]
}

export interface Topic {
  id: string
  title: string
  theme: string
  description: string
  image: string
  alt: string
  status: 'ready' | 'soon'
}

export const topics = topicsData as Topic[]
const files = import.meta.glob<{ default: { resources: Resource[] } }>('./content/sets/*.json', { eager: true })
const resourceSets = Object.values(files).flatMap(file => file.default.resources)
export const resourcesFor = (topicId: string) => resourceSets.filter(resource => resource.topicId === topicId)
export const imageUrl = (name: string) => `${import.meta.env.BASE_URL}images/${name}`

export const languages: Record<Language, string> = {
  en: 'English',
  'zh-Hans': '简体中文',
  ko: '한국어',
  de: 'Deutsch',
}

export const levels: Record<Support, string> = {
  entering: 'Entering',
  emerging: 'Emerging / Developing',
  extended: 'Extended',
}

export const sectionLabels: Record<Section, string> = {
  explore: 'Explore', vocabulary: 'Vocabulary', read: 'Read', watch: 'Watch',
  investigate: 'Investigate', discuss: 'Discuss', write: 'Write',
}

export const sections = Object.keys(sectionLabels) as Section[]
