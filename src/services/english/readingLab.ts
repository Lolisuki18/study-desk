import { MORE_SPEED_ARTICLES } from './speedReading'
import { normalizeAnswer } from '../../utils'

export type TFNGChoice = 'TRUE' | 'FALSE' | 'NOT GIVEN'

/** True / False / Not Given by default; with `options` it is multiple choice (`correct` = "B"); with `answers` a gap to fill. */
export interface ReadingQuestion {
  id: string
  statement: string
  correct: string
  options?: string[]
  answers?: string[]
  explanation: string
  referenceQuote: string
}
export const GAP = '___'
export const optionLetter = (i: number) => String.fromCharCode(65 + i)
/** The right answer, readable on its own. */
export const readingAnswer = (q: ReadingQuestion) => (q.answers ? q.answers.join(' / ') : q.options ? `${q.correct}. ${q.options[q.correct.charCodeAt(0) - 65]}` : q.correct)
export const isReadingCorrect = (q: ReadingQuestion, answer = '') =>
  q.answers ? q.answers.some((a) => normalizeAnswer(a) === normalizeAnswer(answer)) : answer === q.correct

export interface ReadingDrillPassage {
  id: string
  title: string
  academicField: string
  passage: string
  questions: ReadingQuestion[]
}

export interface SpeedReadingArticle {
  id: string
  title: string
  /** a story with made-up people and places: the screen says so */
  madeUp?: boolean
  passage: string
  comprehensionQuiz: {
    question: string
    options: string[]
    correctIndex: number
    explanation: string
  }[]
}

export const TFNG_DRILLS: ReadingDrillPassage[] = [
  {
    id: 'rd-pass-1',
    title: 'The Neurological Foundations of Sleep and Memory',
    academicField: 'Neuroscience & Cognitive Psychology',
    passage: `Recent neuroimaging investigations have elucidated the indispensable role of slow-wave sleep in memory consolidation. During non-rapid eye movement (NREM) sleep stages, neural oscillations within the neocortex synchronize with the hippocampus, orchestrating the transfer of transient memories into long-term architectural storage.
Contrary to historical assumptions that the sleeping brain is merely dormant, metabolic activity in targeted cerebral regions remains surprisingly dynamic. Researchers discovered that subjects deprived of restorative slumber for merely twenty-four hours exhibited a 40 percent deterioration in hippocampal learning capacity compared to well-rested counterparts. However, whether synthetic pharmacological sleep aids can faithfully replicate the neurochemical benefits of natural sleep remains largely unresolved among clinical practitioners.`,
    questions: [
      {
        id: 'q1',
        statement: 'The human brain undergoes complete metabolic inactivity during slow-wave sleep.',
        correct: 'FALSE',
        explanation: 'Đoạn văn nêu rõ: "Contrary to historical assumptions that the sleeping brain is merely dormant, metabolic activity in targeted cerebral regions remains surprisingly dynamic." Vì vậy nhận định não hoàn toàn ngừng hoạt động là sai (FALSE).',
        referenceQuote: 'metabolic activity in targeted cerebral regions remains surprisingly dynamic',
      },
      {
        id: 'q2',
        statement: 'Sleep deprivation significantly impairs the capacity of the hippocampus to acquire new knowledge.',
        correct: 'TRUE',
        explanation: 'Đoạn văn cho biết người bị thiếu ngủ trong 24 giờ suy giảm tới 40% khả năng học hỏi của hồi hải mã ("exhibited a 40 percent deterioration in hippocampal learning capacity"), đồng nghĩa với việc giảm sút nghiêm trọng (TRUE).',
        referenceQuote: 'exhibited a 40 percent deterioration in hippocampal learning capacity',
      },
      {
        id: 'q3',
        statement: 'Prescription sleeping pills have been conclusively proven to be harmful to long-term memory formation.',
        correct: 'NOT GIVEN',
        explanation: 'Đoạn văn chỉ nêu rằng liệu thuốc ngủ có tái tạo được lợi ích sinh hóa của giấc ngủ tự nhiên hay không vẫn chưa được giải quyết ("remains largely unresolved"). Bài không kết luận chúng đã được chứng minh dứt khoát là có hại (NOT GIVEN).',
        referenceQuote: 'whether synthetic pharmacological sleep aids can faithfully replicate... remains largely unresolved',
      },
    ],
  },
  {
    id: 'rd-pass-2',
    title: 'Geothermal Energy Extraction and Tectonic Stability',
    academicField: 'Geophysics & Sustainable Energy',
    passage: `Enhanced Geothermal Systems (EGS) harness subterranean thermal energy by circulating pressurized water through fractured crystalline bedrock miles beneath the Earth surface. This methodology liberates previously inaccessible heat reserves, offering a continuous baseload power supply immune to meteorological fluctuations that restrict solar and wind installations.
Nevertheless, hydraulic stimulation carries inherent environmental consequences. The high-pressure injection of fluid can reactivate dormant fault lines, inducing micro-seismic tremors. In 2006, a pioneer EGS facility in Basel, Switzerland, was permanently decommissioned after generating sustained tremors exceeding magnitude 3.4 on the Richter scale, which provoked widespread residential property damage. Modern engineers have since implemented real-time seismic traffic-light protocols to mitigate these geological risks.`,
    questions: [
      {
        id: 'q4',
        statement: 'Geothermal power generation is unaffected by adverse atmospheric weather conditions.',
        correct: 'TRUE',
        explanation: 'Đoạn văn viết: "offering a continuous baseload power supply immune to meteorological fluctuations that restrict solar and wind installations". "Immune to meteorological fluctuations" đồng nghĩa với không bị ảnh hưởng bởi thời tiết (TRUE).',
        referenceQuote: 'immune to meteorological fluctuations that restrict solar and wind installations',
      },
      {
        id: 'q5',
        statement: 'The Basel geothermal project was terminated solely due to budget shortfalls and construction delays.',
        correct: 'FALSE',
        explanation: 'Đoạn văn nói rõ dự án Basel bị đóng cửa vĩnh viễn sau khi gây ra các cơn địa chấn vượt mức 3.4 độ Richter làm hư hỏng nhà cửa ("permanently decommissioned after generating sustained tremors..."), không phải do thiếu kinh phí (FALSE).',
        referenceQuote: 'permanently decommissioned after generating sustained tremors exceeding magnitude 3.4',
      },
      {
        id: 'q6',
        statement: 'Switzerland currently generates the majority of its electricity from advanced geothermal stations.',
        correct: 'NOT GIVEN',
        explanation: 'Bài đọc chỉ đề cập đến một trạm thí điểm tại Basel bị đóng cửa năm 2006, hoàn toàn không nói tỷ lệ phần trăm điện năng hiện tại của Thụy Sĩ đến từ đâu (NOT GIVEN).',
        referenceQuote: 'In 2006, a pioneer EGS facility in Basel, Switzerland...',
      },
    ],
  },
]

export const SPEED_READING_ARTICLES: SpeedReadingArticle[] = [
  {
    id: 'spd-art-1',
    title: 'Urban Microclimates and The Urban Heat Island Phenomenon',
    passage: `The Urban Heat Island (UHI) effect represents one of the most prominent anthropogenically driven microclimatic transformations of the modern era. Dense metropolitan areas consistently record surface and ambient air temperatures several degrees higher than adjacent rural hinterlands. This thermal disparity stems primarily from the extensive replacement of permeable vegetative landscapes with high thermal mass construction materials, such as asphalt, concrete, and dark masonry. These impermeable surfaces absorb solar radiation throughout peak daylight hours and subsequently re-radiate thermal energy during the nocturnal cycle, severely restricting nighttime atmospheric cooling.

Compounding this radiative imbalance is the continuous emission of anthropogenic heat generated by vehicular combustion engines, centralized HVAC cooling networks, and industrial manufacturing facilities. Furthermore, the geometric configuration of skyscrapers—frequently termed 'urban canyons'—traps radiant heat and significantly reduces mean wind velocities, which impairs natural convective ventilation.

Mitigation strategies increasingly prioritize biophilic urban design. Large-scale municipal initiatives deploy reflective 'cool roofs', expansive vegetative green corridors, and porous permeable pavements designed to retain precipitation for evaporative cooling. Recent computational simulations suggest that elevating urban vegetative canopy coverage by 20 percent can reduce ambient summertime peak temperatures by up to 2.5 degrees Celsius, delivering substantial reductions in municipal energy expenditure and heat-related respiratory hospitalizations.`,
    comprehensionQuiz: [
      {
        question: 'What is identified as the primary cause of heat retention during nocturnal hours?',
        options: [
          'High thermal mass materials like asphalt and concrete re-radiating heat',
          'Excessive air conditioning units operating at night',
          'Heavy industrial manufacturing emissions during nighttime shifts',
          'Severe reduction of atmospheric greenhouse gases',
        ],
        correctIndex: 0,
        explanation: 'Đoạn 1 giải thích: "high thermal mass construction materials... absorb solar radiation... and subsequently re-radiate thermal energy during the nocturnal cycle".',
      },
      {
        question: 'According to computational models, a 20% rise in vegetative canopy can lower peak temperatures by:',
        options: ['Up to 1.0 degree Celsius', 'Up to 2.5 degrees Celsius', 'Up to 5.0 degrees Celsius', 'More than 7.0 degrees Celsius'],
        correctIndex: 1,
        explanation: 'Đoạn 3 ghi rõ: "elevating urban vegetative canopy coverage by 20 percent can reduce ambient summertime peak temperatures by up to 2.5 degrees Celsius".',
      },
    ],
  },
  ...MORE_SPEED_ARTICLES,
]

export const countWords = (text: string) => text.split(/[\s—]+/).filter(Boolean).length

export function computeReadingWpm(wordCount: number, elapsedSeconds: number): number {
  if (elapsedSeconds <= 0) return 0
  return Math.round((wordCount / elapsedSeconds) * 60)
}

export function evaluateWpm(wpm: number): {
  rating: string
  color: string
  description: string
} {
  if (wpm < 150) {
    return {
      rating: 'Dưới 150 từ/phút',
      color: 'text-amber-600 dark:text-amber-400',
      description: 'Tốc độ đọc chậm, cần luyện bỏ thói quen nhẩm từng từ để kịp giờ làm bài 3 passages trong 60 phút.',
    }
  }
  if (wpm < 220) {
    return {
      rating: '150–220 từ/phút',
      color: 'text-blue-600 dark:text-blue-400',
      description: 'Tốc độ đọc khá, có thêm thời gian để soát lại đáp án.',
    }
  }
  return {
    rating: 'Trên 220 từ/phút',
    color: 'text-emerald-600 dark:text-emerald-400',
    description: 'Tốc độ đọc rất nhanh và linh hoạt! Khả năng skimming và scanning cao, tiết kiệm thời gian suy nghĩ.',
  }
}
