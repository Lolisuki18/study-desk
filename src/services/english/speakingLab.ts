import { reportStorageError } from '../storage/errors'
import { extrasChanged } from '../storage/extras'
import { MORE_CUE_CARDS, MORE_PART1_TOPICS } from './speakingMore'

export interface SpeakingPart1Topic {
  id: string
  topic: string
  questions: {
    question: string
    modelAnswer: string
    translation: string
    keyVocab: string[]
  }[]
  examinerTip: string
}

export interface SpeakingPart2CueCard {
  id: string
  title: string
  cuePrompt: string
  bulletPoints: string[]
  preparationTimeSeconds: number
  speakingTimeSeconds: number
  frameworkGuide: {
    part: string
    prompt: string
  }[]
  modelAnswer: string
  translation: string
  lexicalHighlights: string[]
}

export const SPEAKING_PART1_TOPICS: SpeakingPart1Topic[] = [
  {
    id: 'sp1-tech',
    topic: 'Artificial Intelligence & Technology',
    examinerTip: 'Sử dụng thì hiện tại hoàn thành để nói về sự thay đổi và đưa ra ví dụ thực tế từ cuộc sống hàng ngày.',
    questions: [
      {
        question: 'Do you often use artificial intelligence tools in your daily study?',
        modelAnswer: 'Yes, absolutely. AI assistants have become an indispensable part of my study routine. I regularly utilize them to summarize dense academic papers, brainstorm research outlines, and clarify complex theoretical concepts.',
        translation: 'Vâng, chắc chắn rồi. Các công cụ AI đã trở thành một phần không thể thiếu trong thói quen học tập của tôi. Tôi thường xuyên sử dụng chúng để tóm tắt các bài báo khoa học học thuật, phác thảo đề cương nghiên cứu và làm sáng tỏ các khái niệm lý thuyết phức tạp.',
        keyVocab: ['indispensable part', 'dense academic papers', 'brainstorm outlines', 'theoretical concepts'],
      },
      {
        question: 'Do you think AI will replace human teachers in the future?',
        modelAnswer: 'In my perspective, it is highly unlikely. While artificial intelligence can effectively deliver factual information and automate grading, it fundamentally lacks emotional empathy, moral mentorship, and the ability to inspire students.',
        translation: 'Theo quan điểm của tôi, điều đó rất khó xảy ra. Mặc dù trí tuệ nhân tạo có thể truyền đạt thông tin xác thực và chấm điểm tự động một cách hiệu quả, nó căn bản thiếu sự đồng cảm cảm xúc, sự định hướng đạo đức và khả năng truyền cảm hứng cho học sinh.',
        keyVocab: ['highly unlikely', 'factual information', 'emotional empathy', 'moral mentorship'],
      },
    ],
  },
  {
    id: 'sp1-study',
    topic: 'Work & Academic Routine',
    examinerTip: 'Tránh trả lời cụt ngủn chỉ có 1 câu. Hãy mở rộng bằng lý do, cảm xúc hoặc dự định tương lai.',
    questions: [
      {
        question: 'What do you find most demanding about your current course?',
        modelAnswer: 'Undoubtedly, the sheer volume of reading materials and the tight deadlines for semester essays. Balancing rigorous analytical coursework with practical project assignments requires exceptional time management.',
        translation: 'Không còn nghi ngờ gì, khối lượng tài liệu đọc đồ sộ và các hạn chót nộp tiểu luận gấp gáp là áp lực nhất. Việc cân bằng giữa các môn học phân tích chuyên sâu với các bài tập dự án thực tế đòi hỏi kỹ năng quản lý thời gian vượt trội.',
        keyVocab: ['sheer volume', 'rigorous coursework', 'exceptional time management'],
      },
      {
        question: 'Do you prefer studying alone or in a study group?',
        modelAnswer: 'I lean towards studying independently when tackling intricate concepts that require deep concentration. However, collaborative study sessions are truly invaluable for peer feedback and brainstorming alternative viewpoints.',
        translation: 'Tôi thiên về tự học một mình khi giải quyết các khái niệm phức tạp cần sự tập trung cao độ. Tuy nhiên, các buổi học nhóm hợp tác lại rất vô giá để nhận góp ý từ bạn bè và tìm kiếm các góc nhìn mới.',
        keyVocab: ['lean towards', 'intricate concepts', 'deep concentration', 'invaluable for peer feedback'],
      },
    ],
  },
  ...MORE_PART1_TOPICS,
]

export const SPEAKING_PART2_CUE_CARDS: SpeakingPart2CueCard[] = [
  {
    id: 'sp2-speech',
    title: 'An Impressive Presentation or Speech',
    cuePrompt: 'Describe an impressive presentation or speech that you attended.',
    bulletPoints: [
      'Who the speaker was',
      'What the topic was about',
      'Where and when you heard it',
      'And explain why it left a profound impression on you',
    ],
    preparationTimeSeconds: 60,
    speakingTimeSeconds: 120,
    frameworkGuide: [
      { part: 'Introduction (15s)', prompt: 'Name the speaker, event, and general topic.' },
      { part: 'Setting the Scene (30s)', prompt: 'Describe the venue, atmosphere, and the audience expectation.' },
      { part: 'Core Message (45s)', prompt: 'Detail the compelling points, charismatic delivery, and visual aids.' },
      { part: 'Personal Reflection (30s)', prompt: 'Explain the lasting takeaway and how it reshaped your mindset.' },
    ],
    modelAnswer: 'I would like to talk about an exceptional presentation delivered by a renowned environmental scientist at our university annual symposium last year. The keynote address focused on accelerating renewable energy adoption in developing nations. What struck me most was not just the speaker authoritative command of quantitative data, but his captivating delivery. Rather than bombarding the audience with overwhelming statistics, he wove real-world case studies into a cohesive narrative. He illustrated vividly how solar micro-grids transformed remote mountainous villages. By the conclusion, the entire auditorium gave a standing ovation. This speech profoundly shifted my perspective on sustainable technology, proving that innovative solutions can bridge socioeconomic disparities.',
    translation: 'Tôi xin chia sẻ về một bài thuyết trình xuất sắc của một nhà khoa học môi trường danh tiếng tại hội thảo thường niên của trường tôi năm ngoái. Bài phát biểu chủ đạo tập trung vào việc đẩy nhanh ứng dụng năng lượng tái tạo ở các quốc gia đang phát triển. Điều gây ấn tượng nhất với tôi không chỉ là sự am hiểu vững vàng về số liệu mà còn ở phong cách truyền đạt lôi cuốn. Thay vì dồn dập đưa ra những con số thống kê quá tải, ông đan các ví dụ thực tế thành một câu chuyện mạch lạc. Ông minh họa sống động cách các lưới điện mặt trời nhỏ đã thay đổi những ngôi làng miền núi xa xôi. Khi bài nói kết thúc, cả khán phòng đứng dậy vỗ tay. Bài phát biểu này đã thay đổi sâu sắc góc nhìn của tôi về công nghệ bền vững, chứng minh rằng các giải pháp sáng tạo có thể thu hẹp chênh lệch kinh tế xã hội.',
    lexicalHighlights: ['exceptional presentation', 'keynote address', 'authoritative command', 'captivating delivery', 'standing ovation', 'socioeconomic disparities'],
  },
  {
    id: 'sp2-problem',
    title: 'A Challenging Obstacle You Overcame',
    cuePrompt: 'Describe a difficult problem you encountered and successfully resolved.',
    bulletPoints: [
      'What the problem was',
      'When and how it arose',
      'What steps you took to tackle it',
      'And explain how you felt once it was solved',
    ],
    preparationTimeSeconds: 60,
    speakingTimeSeconds: 120,
    frameworkGuide: [
      { part: 'Context & Difficulty (20s)', prompt: 'What was at stake and why was it challenging?' },
      { part: 'Action Plan (50s)', prompt: 'Break down the analytical and practical steps taken.' },
      { part: 'Turning Point (20s)', prompt: 'How was the deadlock broken?' },
      { part: 'Outcome & Learning (30s)', prompt: 'Describe the sense of relief and lifelong lesson gained.' },
    ],
    modelAnswer: 'A notable challenge that comes to mind occurred during our final semester capstone project. Our team was developing an automated data processing system, but two weeks prior to submission, a critical software glitch caused severe data corruption. Tensions ran high and morale plummeted. Realizing that panic would yield nothing, I organized an emergency triage session. We methodically isolated the faulty algorithmic components and established a continuous version control protocol. Working around the clock, we re-architected the database queries and verified every edge case. Overcoming this hurdle was an immensely gratifying milestone that taught me resilience and composure under immense pressure.',
    translation: 'Một thử thách đáng chú ý mà tôi nhớ tới là trong dự án tốt nghiệp học kỳ cuối. Nhóm chúng tôi phát triển một hệ thống xử lý dữ liệu tự động, nhưng chỉ hai tuần trước ngày nộp, một lỗi phần mềm nghiêm trọng đã làm hỏng nặng dữ liệu. Không khí căng thẳng và tinh thần cả nhóm sa sút. Nhận ra rằng hoảng loạn chẳng ích gì, tôi tổ chức một buổi họp khẩn để phân loại vấn đề. Chúng tôi lần lượt cô lập các thành phần thuật toán bị lỗi và đặt ra quy trình quản lý phiên bản liên tục. Làm việc suốt ngày đêm, chúng tôi thiết kế lại các truy vấn cơ sở dữ liệu và kiểm tra mọi trường hợp đặc biệt. Vượt qua trở ngại này là một cột mốc vô cùng mãn nguyện, dạy tôi sự kiên cường và bình tĩnh dưới áp lực rất lớn.',
    lexicalHighlights: ['notable challenge', 'capstone project', 'morale plummeted', 'emergency triage', 'methodically isolated', 'immensely gratifying'],
  },
  ...MORE_CUE_CARDS,
]

export const DEFAULT_SHADOW_SENTENCE =
  'Technological innovation plays a pivotal role in boosting domestic productivity and international competitiveness.'

/** The learner's own text for shadowing. */
const SHADOW_KEY = 'psh.shadow_text'
export function getShadowText(): string {
  try {
    return localStorage.getItem(SHADOW_KEY) ?? ''
  } catch {
    return ''
  }
}
export function saveShadowText(text: string) {
  try {
    if (text.trim()) localStorage.setItem(SHADOW_KEY, text)
    else localStorage.removeItem(SHADOW_KEY)
    extrasChanged()
  } catch (e) {
    reportStorageError(e)
  }
}

// Speech recognition helper
export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false
  return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window
}

export function computePronunciationAccuracy(spoken: string, reference: string): {
  accuracy: number
  matchedWords: string[]
  missingWords: string[]
} {
  const cleanSpoken = spoken.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(Boolean)
  const cleanRef = reference.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(Boolean)

  if (!cleanRef.length) return { accuracy: 0, matchedWords: [], missingWords: [] }

  const spokenSet = new Set(cleanSpoken)
  const matchedWords: string[] = []
  const missingWords: string[] = []

  for (const w of cleanRef) {
    if (spokenSet.has(w)) {
      matchedWords.push(w)
    } else {
      missingWords.push(w)
    }
  }

  const accuracy = Math.round((matchedWords.length / cleanRef.length) * 100)
  return { accuracy, matchedWords, missingWords }
}
