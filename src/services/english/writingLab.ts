import { MORE_PARAPHRASE_DRILLS, MORE_WRITING_PROMPTS } from './writingMore'

/** The figure of a Task 1. At most 4 series (the chart has 4 checked colours); `step` is the distance between two axis marks. */
export interface TaskChartData {
  type: 'bar' | 'line' | 'table'
  title: string
  unit: string
  step: number
  categories: string[]
  series: { name: string; values: number[] }[]
}

/** The question as text, with the figures of its chart: an AI service cannot see the chart. */
export const promptText = ({ prompt, chart }: Pick<WritingPrompt, 'prompt' | 'chart'>): string =>
  chart
    ? `${prompt}\n\n${chart.title} (${chart.unit}):\n${chart.series.map((s) => `- ${s.name}: ${s.values.map((v, i) => `${chart.categories[i]} = ${v}`).join(', ')}`).join('\n')}`
    : prompt

export interface WritingPrompt {
  id: string
  taskType: 'Task 1' | 'Task 2'
  title: string
  prompt: string
  targetWordCount: number
  recommendedMinutes: number
  /** Task 1 only; an uploaded task has none */
  chart?: TaskChartData
  band8Sample: string
  modelHighlights: string[]
}

export interface ParaphraseDrill {
  id: string
  original: string
  strategy: string
  modelAnswer: string
  keyElements: string[]
  explanation: string
}

export const WRITING_PROMPTS: WritingPrompt[] = [
  {
    id: 'wp-task2-tech',
    taskType: 'Task 2',
    title: 'Technology & Social Isolation',
    prompt: 'Some people argue that technological advancements have isolated individuals from authentic social interactions, while others believe technology has fostered unprecedented global connectivity. Discuss both views and give your own opinion.',
    targetWordCount: 250,
    recommendedMinutes: 40,
    band8Sample: `The pervasive integration of digital technology into contemporary life has sparked intense debate regarding its social repercussions. While detractors contend that screen saturation breeds emotional alienation, proponents argue that digital communication bridges geographical divides. In my view, although excessive virtual immersion undoubtedly erodes face-to-face interpersonal rapport, technology fundamentally acts as an empowering conduit for global solidarity when utilized with deliberate moderation.

On the one hand, excessive reliance on digital devices can precipitate acute social atomization. Modern communication often favors brief, curated interactions on social media platforms over spontaneous, nuanced dialogue. Consequently, individuals frequently experience psychological isolation despite being perpetually connected. Furthermore, the addictive design of algorithmic feeds diverts valuable hours away from communal activities and familial bonding, thereby diminishing authentic conversational competence among younger generations.

On the other hand, technological advancements have democratized human connection across unprecedented distances. Online platforms enable geographically dispersed diaspora communities to preserve their cultural heritage and maintain vital connections with kin. Moreover, collaborative educational forums and digital support groups provide an indispensable sanctuary for marginalized populations who might otherwise lack empathetic local companionship. Without such tools, many elderly or disabled people would find it considerably harder to take part in everyday social life. Remote collaboration tools have similarly proven that international partnerships can flourish seamlessly without physical proximity.

In conclusion, while unrestricted screen usage poses undeniable hazards to organic interpersonal interactions, technology itself remains an extraordinary instrument of cohesion. The pivotal imperative lies not in rejecting digital progress, but in cultivating digital mindfulness to preserve genuine human empathy alongside virtual efficiency.`,
    modelHighlights: ['pervasive integration', 'social repercussions', 'emotional alienation', 'empowering conduit', 'social atomization', 'curated interactions', 'psychological isolation', 'democratized human connection', 'indispensable sanctuary', 'digital mindfulness'],
  },
  {
    id: 'wp-task1-energy',
    taskType: 'Task 1',
    title: 'Renewable Electricity Generation (2000-2020)',
    prompt: 'The chart details the proportion of electricity produced from renewable energy sources across four European nations between 2000 and 2020. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
    targetWordCount: 150,
    recommendedMinutes: 20,
    // read off the sample below
    chart: {
      type: 'bar',
      title: 'Electricity from renewable sources',
      unit: '% of all electricity',
      step: 20,
      categories: ['Denmark', 'Germany', 'Spain', 'UK'],
      series: [
        { name: '2000', values: [25, 12, 15, 3] },
        { name: '2020', values: [52, 40, 38, 35] },
      ],
    },
    band8Sample: `The bar chart illustrates the percentage of electrical power generated from renewable alternatives across four European nations—namely Germany, Denmark, Spain, and the United Kingdom—over a twenty-year period from 2000 to 2020.

Overall, it is immediately apparent that all four countries experienced substantial upward trajectories in their clean energy adoption. Denmark consistently dominated the cohort throughout the entire timeframe, while the United Kingdom exhibited the most dramatic acceleration despite starting from the lowest base.

In 2000, Denmark generated approximately 25% of its electricity through renewables, a figure that climbed steadily to surpass 50% by 2020. Germany and Spain followed a comparable upward momentum, rising from roughly 12% and 15% in 2000 to approximately 40% and 38% respectively by the end of the survey period.

In stark contrast, the United Kingdom began with a negligible renewable share of just 3% in 2000. However, spurred by massive offshore wind investments, British renewable production surged precipitously to reach 35% in 2020, effectively bridging the statistical disparity with Spain and Germany.`,
    modelHighlights: ['upward trajectories', 'consistently dominated', 'dramatic acceleration', 'lowest base', 'upward momentum', 'in stark contrast', 'negligible renewable share', 'surged precipitously', 'bridging the statistical disparity'],
  },
  ...MORE_WRITING_PROMPTS,
]

export const ACADEMIC_WORD_LIST: string[] = [
  'substantial', 'phenomenon', 'predominantly', 'consequently', 'furthermore',
  'nevertheless', 'diminish', 'detrimental', 'beneficial', 'correlation',
  'underlying', 'facilitate', 'advocate', 'disparity', 'inevitable',
  'comprehensive', 'implement', 'accelerate', 'mitigate', 'paradigm',
  'resilience', 'paramount', 'crucial', 'proportion', 'fluctuation',
  'precipitous', 'counterpart', 'divergence', 'preponderance', 'unprecedented',
  'repercussions', 'manifest', 'empirical', 'indispensable', 'profoundly',
  'catalyst', 'intrinsic', 'pervasive', 'atomization', 'conduit',
  'democratized', 'mindfulness', 'sanctuary', 'cohesion', 'imperative',
]

export const INFORMAL_WARNINGS: { phrase: string; alternative: string; explanation: string }[] = [
  { phrase: 'a lot of', alternative: 'a substantial number of / a considerable amount of', explanation: 'Cụm từ quá thông tục trong văn viết học thuật.' },
  { phrase: 'lots of', alternative: 'a great deal of / numerous', explanation: 'Nên thay bằng các từ chỉ số lượng mang tính học thuật.' },
  { phrase: 'kids', alternative: 'children / adolescents / youth', explanation: 'Từ ngữ giao tiếp hằng ngày, tránh dùng trong Writing Task 1 & 2.' },
  { phrase: 'good', alternative: 'beneficial / advantageous / favorable / commendable', explanation: 'Từ quá chung chung, hãy dùng tính từ học thuật chính xác hơn.' },
  { phrase: 'bad', alternative: 'detrimental / adverse / deleterious / catastrophic', explanation: 'Từ quá sơ sài và mờ nhạt trong tiểu luận học thuật.' },
  { phrase: 'stuff', alternative: 'aspects / factors / components / materials', explanation: 'Không bao giờ dùng stuff trong IELTS Academic Writing.' },
  { phrase: 'things', alternative: 'elements / issues / dimensions / variables', explanation: 'Nên chỉ rõ bản chất cụ thể thay vì dùng thing/things mơ hồ.' },
  { phrase: 'really', alternative: 'profoundly / significantly / remarkably / extraordinarily', explanation: 'Trạng từ really thường chỉ hợp với văn nói.' },
  { phrase: 'very', alternative: 'exceedingly / substantially / inherently', explanation: 'Luyện tập dùng các động từ hoặc tính từ mạnh thay vì thêm very.' },
  { phrase: 'gonna', alternative: 'going to', explanation: 'Tiếng lóng văn nói tuyệt đối tránh.' },
  { phrase: 'wanna', alternative: 'want to / wish to', explanation: 'Tiếng lóng văn nói tuyệt đối tránh.' },
  { phrase: 'nowadays', alternative: 'in contemporary society / in recent decades', explanation: 'Nowadays bị dùng quá nhiều nên dễ thành câu mở bài rập khuôn.' },
  { phrase: 'in a nutshell', alternative: 'in conclusion / to synthesize', explanation: 'Thành ngữ thông tục quá thân mật, không hợp Academic Writing.' },
  { phrase: 'more and more', alternative: 'an increasing number of / increasingly', explanation: 'Cụm từ lặp, nên dùng phó từ increasingly.' },
]

export const PARAPHRASE_DRILLS: ParaphraseDrill[] = [
  {
    id: 'para-1',
    original: 'Many students use smartphones during classes because they find lectures boring.',
    strategy: 'Nominalization & Academic Vocabulary',
    modelAnswer: 'A substantial proportion of students resort to smartphone usage in lectures primarily due to perceived disengagement with teaching materials.',
    keyElements: ['substantial proportion', 'resort to', 'perceived disengagement'],
    explanation: 'Chuyển động từ "use" thành cụm danh từ "smartphone usage", thay "find lectures boring" bằng "perceived disengagement with teaching materials".',
  },
  {
    id: 'para-2',
    original: 'The government should spend more money on public transport to reduce traffic congestion.',
    strategy: 'Passive Construction & Formal Verbs',
    modelAnswer: 'Increased public funding ought to be allocated toward municipal transit infrastructure to alleviate vehicular congestion.',
    keyElements: ['allocated toward', 'municipal transit infrastructure', 'alleviate vehicular congestion'],
    explanation: 'Dùng thể bị động "ought to be allocated toward", nâng cấp "traffic congestion" thành "vehicular congestion", "reduce" thành "alleviate".',
  },
  {
    id: 'para-3',
    original: 'Fast food makes people gain weight and causes serious health problems like diabetes.',
    strategy: 'Cause-and-effect Nominalization',
    modelAnswer: 'The habitual consumption of processed fast foods precipitates rapid weight gain and induces chronic metabolic conditions, such as diabetes.',
    keyElements: ['habitual consumption', 'precipitates', 'induces chronic metabolic conditions'],
    explanation: 'Thay "makes people gain weight" bằng "precipitates rapid weight gain", "causes health problems" bằng "induces chronic metabolic conditions".',
  },
  ...MORE_PARAPHRASE_DRILLS,
]

export function analyzeWritingText(text: string): {
  wordCount: number
  characterCount: number
  awlWords: string[]
  awlDensityPct: number
  informalFound: { phrase: string; alternative: string; explanation: string }[]
} {
  const words = text
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .split(/\s+/)
    .filter(Boolean)

  const wordCount = words.length
  const characterCount = text.length

  if (!wordCount) {
    return {
      wordCount: 0,
      characterCount: 0,
      awlWords: [],
      awlDensityPct: 0,
      informalFound: [],
    }
  }

  const wordSet = new Set(words)
  const awlMatched: string[] = []
  for (const awl of ACADEMIC_WORD_LIST) {
    if (wordSet.has(awl) || words.some((w) => w.startsWith(awl.slice(0, -2)))) {
      awlMatched.push(awl)
    }
  }

  const lowerText = text.toLowerCase()
  const informalFound = INFORMAL_WARNINGS.filter((item) =>
    new RegExp(`\\b${item.phrase}\\b`, 'i').test(lowerText)
  )

  const awlDensityPct = Math.round((awlMatched.length / wordCount) * 100)

  return {
    wordCount,
    characterCount,
    awlWords: awlMatched,
    awlDensityPct,
    informalFound,
  }
}
