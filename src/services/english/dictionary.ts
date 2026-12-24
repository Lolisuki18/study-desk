import { fold } from '../../utils/search'
import { getEnglishEntries } from './ielts'

export interface DictionaryEntry {
  word: string
  ipa: string
  pos: string
  meaningVi: string
  definitionEn: string
  examples: string[]
  collocations: string[]
  synonyms: string[]
  antonyms: string[]
  /** a theme, or the title of the deck the word comes from */
  topic: string
}

export const OFFLINE_DICTIONARY: DictionaryEntry[] = [
  {
    word: 'substantial',
    ipa: '/səbˈstæn.ʃəl/',
    pos: 'adj.',
    meaningVi: 'Đáng kể, to lớn về số lượng hoặc giá trị',
    definitionEn: 'Large in amount, size, or importance.',
    examples: [
      'The government invested a substantial amount of money into renewable energy.',
      'There is substantial evidence supporting the correlation between sleep and academic performance.',
    ],
    collocations: ['substantial amount', 'substantial increase', 'substantial evidence', 'substantial progress'],
    synonyms: ['considerable', 'significant', 'momentous', 'appreciable'],
    antonyms: ['negligible', 'insignificant', 'trivial', 'minor'],
    topic: 'General Academic',
  },
  {
    word: 'unprecedented',
    ipa: '/ʌnˈpres.ɪ.den.tɪd/',
    pos: 'adj.',
    meaningVi: 'Chưa từng có tiền lệ, chưa từng xảy ra trước đây',
    definitionEn: 'Never having happened or existed in the past.',
    examples: [
      'The sudden pandemic caused an unprecedented disruption to international aviation.',
      'Modern society has achieved an unprecedented level of technological connectivity.',
    ],
    collocations: ['unprecedented scale', 'unprecedented growth', 'unprecedented crisis', 'unprecedented challenge'],
    synonyms: ['groundbreaking', 'unrivaled', 'novel', 'unparalleled'],
    antonyms: ['commonplace', 'familiar', 'conventional', 'precedented'],
    topic: 'Technology',
  },
  {
    word: 'mitigate',
    ipa: '/ˈmɪt.ɪ.ɡeɪt/',
    pos: 'v.',
    meaningVi: 'Giảm nhẹ, làm dịu bớt mức độ nghiêm trọng hoặc tác hại',
    definitionEn: 'To make something less severe, serious, or painful.',
    examples: [
      'Urban planners must implement biophilic design to mitigate the heat island effect.',
      'Comprehensive educational reforms could help mitigate socioeconomic inequality.',
    ],
    collocations: ['mitigate risks', 'mitigate the impact', 'mitigate pollution', 'mitigate climate change'],
    synonyms: ['alleviate', 'attenuate', 'diminish', 'palliate'],
    antonyms: ['exacerbate', 'aggravate', 'intensify', 'worsen'],
    topic: 'Environment',
  },
  {
    word: 'deterioration',
    ipa: '/dɪˌtɪə.ri.əˈreɪ.ʃən/',
    pos: 'n.',
    meaningVi: 'Sự suy giảm, sự xuống cấp về chất lượng hoặc tình trạng',
    definitionEn: 'The process of becoming progressively worse.',
    examples: [
      'Sleep deprivation causes a severe deterioration in cognitive memory consolidation.',
      'The rapid deterioration of historical monuments is exacerbated by acid precipitation.',
    ],
    collocations: ['rapid deterioration', 'sharp deterioration', 'prevent deterioration'],
    synonyms: ['decline', 'degeneration', 'decay', 'degradation'],
    antonyms: ['amelioration', 'improvement', 'enhancement'],
    topic: 'General Academic',
  },
  {
    word: 'disparity',
    ipa: '/dɪˈspær.ə.ti/',
    pos: 'n.',
    meaningVi: 'Sự chênh lệch lớn, sự bất bình đẳng không hợp lý',
    definitionEn: 'A great difference between things, often unfair.',
    examples: [
      'There remains an alarming income disparity between metropolitan and rural communities.',
      'Bridging the technological disparity among developing nations requires international subsidies.',
    ],
    collocations: ['glaring disparity', 'economic disparity', 'bridge the disparity', 'growing disparity'],
    synonyms: ['inequality', 'divergence', 'imbalance', 'disproportion'],
    antonyms: ['parity', 'equality', 'similarity'],
    topic: 'Society',
  },
  {
    word: 'paradigm',
    ipa: '/ˈpær.ə.daɪm/',
    pos: 'n.',
    meaningVi: 'Mô hình, khuôn mẫu tư duy hoặc lý thuyết kiểu mẫu',
    definitionEn: 'A typical example or pattern of something; a model or worldview.',
    examples: [
      'Artificial intelligence represents a fundamental paradigm shift in contemporary education.',
      'The research introduced a brand new paradigm for testing cryptographic algorithms.',
    ],
    collocations: ['paradigm shift', 'dominant paradigm', 'adopt a paradigm'],
    synonyms: ['model', 'archetype', 'prototype', 'framework'],
    antonyms: ['anomaly', 'aberration'],
    topic: 'Technology',
  },
  {
    word: 'accommodate',
    ipa: '/əˈkɒm.ə.deɪt/',
    pos: 'v.',
    meaningVi: 'Cung cấp chỗ ở; đáp ứng hoặc điều chỉnh cho phù hợp với nhu cầu',
    definitionEn: 'To provide lodging or sufficient space for; to fit in with the wishes or needs of.',
    examples: [
      'The university dormitories were expanded to accommodate an influx of international scholars.',
      'Public infrastructure must be upgraded to accommodate rapid population expansion.',
    ],
    collocations: ['accommodate the needs', 'accommodate visitors', 'easily accommodate'],
    synonyms: ['lodge', 'house', 'adapt to', 'cater to'],
    antonyms: ['reject', 'exclude', 'impede'],
    topic: 'General Academic',
  },
  {
    word: 'questionnaire',
    ipa: '/ˌkwes.tʃəˈneər/',
    pos: 'n.',
    meaningVi: 'Bảng câu hỏi khảo sát (bẫy chính tả thường gặp: 2 chữ n)',
    definitionEn: 'A set of printed or written questions with a choice of answers, devised for the purposes of a survey.',
    examples: [
      'Participants completed an online questionnaire evaluating consumer sentiment.',
      'The researchers distributed three hundred questionnaires across various demographic segments.',
    ],
    collocations: ['distribute questionnaires', 'complete a questionnaire', 'questionnaire survey'],
    synonyms: ['survey', 'poll', 'inquiry'],
    antonyms: [],
    topic: 'Education',
  },
  {
    word: 'environment',
    ipa: '/ɪnˈvaɪ.rən.mənt/',
    pos: 'n.',
    meaningVi: 'Môi trường sống, môi trường xung quanh (chú ý chữ n trước m)',
    definitionEn: 'The surroundings or conditions in which a person, animal, or plant lives.',
    examples: [
      'Collaborative classrooms cultivate a supportive learning environment for pupils.',
      'Industrial pollutants pose dire hazards to the delicate marine environment.',
    ],
    collocations: ['working environment', 'protect the environment', 'environmental degradation'],
    synonyms: ['surroundings', 'ecosystem', 'milieu'],
    antonyms: [],
    topic: 'Environment',
  },
  {
    word: 'resilience',
    ipa: '/rɪˈzɪl.jəns/',
    pos: 'n.',
    meaningVi: 'Khả năng phục hồi nhanh chóng sau khó khăn hoặc khủng hoảng',
    definitionEn: 'The capacity to recover quickly from difficulties; toughness.',
    examples: [
      'Students demonstrated remarkable mental resilience while preparing for grueling examinations.',
      'Cultivating economic resilience is paramount for small island developing states.',
    ],
    collocations: ['emotional resilience', 'economic resilience', 'build resilience', 'display resilience'],
    synonyms: ['tenacity', 'endurance', 'fortitude', 'perseverance'],
    antonyms: ['fragility', 'vulnerability', 'weakness'],
    topic: 'Society',
  },
  {
    word: 'alleviate',
    ipa: '/əˈliː.vi.eɪt/',
    pos: 'v.',
    meaningVi: 'Làm nhẹ bớt nỗi đau, giảm thiểu khó khăn hoặc tắc nghẽn',
    definitionEn: 'To make suffering, deficiency, or a problem less severe.',
    examples: [
      'Subsidizing public transit systems will alleviate severe urban vehicular congestion.',
      'Government welfare initiatives seek to alleviate extreme poverty in rural provinces.',
    ],
    collocations: ['alleviate poverty', 'alleviate traffic congestion', 'alleviate symptoms'],
    synonyms: ['relieve', 'ease', 'mitigate', 'assuage'],
    antonyms: ['aggravate', 'intensify', 'exacerbate'],
    topic: 'Economy',
  },
  {
    word: 'correlation',
    ipa: '/ˌkɒr.əˈleɪ.ʃən/',
    pos: 'n.',
    meaningVi: 'Mối tương quan, sự liên quan mật thiết giữa hai yếu tố',
    definitionEn: 'A mutual relationship or connection between two or more things.',
    examples: [
      'Empirical studies revealed a direct correlation between physical exercise and cognitive clarity.',
      'Correlation does not inherently imply causation in observational medical trials.',
    ],
    collocations: ['strong correlation', 'direct correlation', 'positive correlation', 'negative correlation'],
    synonyms: ['connection', 'interrelation', 'association', 'linkage'],
    antonyms: ['independence', 'disconnection', 'disparity'],
    topic: 'General Academic',
  },
  {
    word: 'indispensable',
    ipa: '/ˌɪn.dɪˈspen.sə.bəl/',
    pos: 'adj.',
    meaningVi: 'Không thể thiếu được, vô cùng cần thiết',
    definitionEn: 'Absolutely necessary or essential.',
    examples: [
      'High-speed internet has become an indispensable asset for higher education distance learning.',
      'Emotional empathy is an indispensable attribute for healthcare professionals.',
    ],
    collocations: ['indispensable tool', 'indispensable role', 'prove indispensable'],
    synonyms: ['vital', 'essential', 'imperative', 'crucial'],
    antonyms: ['dispensable', 'redundant', 'superfluous', 'unnecessary'],
    topic: 'Education',
  },
  {
    word: 'phenomenon',
    ipa: '/fəˈnɒm.ɪ.nən/',
    pos: 'n.',
    meaningVi: 'Hiện tượng (chú ý số nhiều là phenomena)',
    definitionEn: 'A fact or situation that is observed to exist or happen, especially one whose cause is in question.',
    examples: [
      'The Urban Heat Island is a well-documented microclimatic phenomenon in metropolitan regions.',
      'Social media viral trends represent a peculiar psychological phenomenon among teenagers.',
    ],
    collocations: ['cultural phenomenon', 'natural phenomenon', 'global phenomenon'],
    synonyms: ['occurrence', 'event', 'marvel', 'development'],
    antonyms: [],
    topic: 'General Academic',
  },
  {
    word: 'predominantly',
    ipa: '/prɪˈdɒm.ɪ.nənt.li/',
    pos: 'adv.',
    meaningVi: 'Phần lớn, chủ yếu là, chiếm ưu thế',
    definitionEn: 'Mainly, for the most part.',
    examples: [
      'The workforce in rural farming communities consists predominantly of manual laborers.',
      'Renewable electricity in Norway is predominantly generated by hydroelectric facilities.',
    ],
    collocations: ['predominantly female', 'predominantly male', 'predominantly composed of'],
    synonyms: ['primarily', 'principally', 'largely', 'chiefly'],
    antonyms: ['secondarily', 'minimally'],
    topic: 'Economy',
  },
  {
    word: 'precipitate',
    ipa: '/prɪˈsɪp.ɪ.teɪt/',
    pos: 'v.',
    meaningVi: 'Gây ra đột ngột, đẩy nhanh một sự việc tiêu cực diễn ra sớm hơn',
    definitionEn: 'To cause an event or situation, typically one that is bad or undesirable, to happen suddenly or prematurely.',
    examples: [
      'The sudden collapse of major commercial banks precipitated a worldwide financial recession.',
      'Excessive consumer debt can precipitate acute socioeconomic crises.',
    ],
    collocations: ['precipitate a crisis', 'precipitate decline', 'precipitate conflict'],
    synonyms: ['trigger', 'instigate', 'accelerate', 'provoke'],
    antonyms: ['prevent', 'hinder', 'delay'],
    topic: 'Economy',
  },
  {
    word: 'counterpart',
    ipa: '/ˈkaʊn.tə.pɑːt/',
    pos: 'n.',
    meaningVi: 'Đối phương, bên tương ứng (trong so sánh đối chiếu Task 1 & 2)',
    definitionEn: 'A person or thing holding a position or performing a function that corresponds to that of another person or thing in another place.',
    examples: [
      'Graduates from prestigious universities earn substantially higher starting wages than their peers at regional counterparts.',
      'The Danish renewable energy sector surged far ahead of its European counterparts.',
    ],
    collocations: ['international counterparts', 'European counterparts', 'male counterparts', 'female counterparts'],
    synonyms: ['equivalent', 'peer', 'colleague', 'opposite number'],
    antonyms: [],
    topic: 'Economy',
  },
]

/** The built-in entries, then the words of the English decks (the learner's word book included). The first one wins. */
function allEntries(): DictionaryEntry[] {
  const out = new Map(OFFLINE_DICTIONARY.map((e) => [e.word.toLowerCase(), e]))
  for (const { collection, item } of getEnglishEntries()) {
    if (item.type !== 'vocabulary') continue
    const c = item.content
    const key = c.term.trim().toLowerCase()
    if (!out.has(key))
      out.set(key, {
        word: c.term,
        ipa: c.pronunciation ?? '',
        pos: c.partOfSpeech ?? '',
        meaningVi: c.meaning,
        definitionEn: '',
        examples: c.example ? [c.example] : [],
        collocations: c.collocations ?? [],
        synonyms: c.synonyms ?? [],
        antonyms: [],
        topic: collection.title,
      })
  }
  return [...out.values()]
}

const letters = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')

/** The words an inflected form may come from: "emissions", "studies", "implemented", "planning", "perceived". */
function baseForms(w: string): string[] {
  const rules: [RegExp, string][] = [
    [/ies$/, 'y'], [/ied$/, 'y'], [/s$/, ''], [/es$/, ''], [/d$/, ''], [/ed$/, ''], [/ing$/, 'e'], [/ing$/, ''], [/([a-z])\1(?:ed|ing)$/, '$1'],
  ]
  // a base of 3 letters or fewer would mostly be another word ("news" is not "new")
  return rules.filter(([end]) => end.test(w)).map(([end, to]) => w.replace(end, to)).filter((b) => b.length > 3)
}

/** The word itself, however it is written, else the word it is a form of. */
export function lookupWord(query: string): DictionaryEntry | null {
  const clean = query.trim().toLowerCase()
  if (!clean) return null
  const all = allEntries()
  const bare = letters(clean)
  const exact = (w: string) => all.find((e) => e.word.toLowerCase() === w)
  return exact(clean) ?? all.find((e) => bare && letters(e.word) === bare) ?? baseForms(clean).map(exact).find(Boolean) ?? null
}

/** The word itself first, then words starting with the query, then the other matches. */
export function searchDictionary(query: string, limit: number = 8): DictionaryEntry[] {
  const clean = query.trim().toLowerCase()
  const all = allEntries()
  if (!clean) return all.slice(0, limit)
  const found = lookupWord(clean)?.word
  const rank = (e: DictionaryEntry) => (e.word === found ? 0 : e.word.toLowerCase().startsWith(clean) ? 1 : 2)

  return all.filter(
    (entry) =>
      entry.word === found ||
      entry.word.toLowerCase().includes(clean) ||
      fold(entry.meaningVi).includes(fold(clean)) ||
      entry.collocations.some((c) => c.toLowerCase().includes(clean)) ||
      entry.synonyms.some((s) => s.toLowerCase().includes(clean))
  )
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, limit)
}
