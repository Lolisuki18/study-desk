import { SAMPLE_LESSON } from './listeningLessons'
import type { Skill } from './englishTasks'

/** Everything the learner needs to make an English file: its name, a sample, and a prompt for ChatGPT / Claude. */
export type FileKind = 'listening' | Skill

export const KIND_NAME: Record<FileKind, string> = { listening: 'bài nghe', reading: 'bài đọc', speaking: 'đề nói', writing: 'đề viết' }

export const SAMPLES: Record<FileKind, object> = {
  listening: SAMPLE_LESSON,
  reading: {
    skill: 'reading',
    title: 'Bài đọc mẫu: Community Gardens',
    field: 'Urban Life',
    passage:
      'Community gardens are shared pieces of land where local residents grow vegetables and flowers. In many towns they are looked after entirely by volunteers.\n\nPeople who join a garden often say that they meet neighbours they had never spoken to before. Most gardens ask their members to work at least two hours a week.',
    questions: [
      { statement: 'Some community gardens are run only by volunteers.', correct: 'TRUE', explanation: 'Bài viết rằng ở nhiều thị trấn, vườn hoàn toàn do tình nguyện viên chăm sóc.', quote: 'they are looked after entirely by volunteers' },
      { statement: 'Members of most gardens can choose never to work there.', correct: 'FALSE', explanation: 'Phần lớn vườn yêu cầu làm ít nhất hai giờ mỗi tuần.', quote: 'work at least two hours a week' },
      { statement: 'Vegetables from the gardens are sold at local markets.', correct: 'NOT GIVEN', explanation: 'Bài không nói rau được dùng hay bán ở đâu.' },
      { statement: 'What do people often say about joining a garden?', options: ['It saves them money.', 'It helps them meet neighbours.', 'It takes too much time.'], correct: 'B', explanation: 'Họ nói rằng họ gặp được những người hàng xóm chưa từng trò chuyện.', quote: 'they meet neighbours they had never spoken to before' },
      { statement: 'Most gardens ask members to work for at least ___ a week.', answers: ['two hours', '2 hours'], explanation: 'Câu cuối của bài nêu số giờ tối thiểu.', quote: 'at least two hours a week' },
    ],
  },
  speaking: {
    skill: 'speaking',
    title: 'Đề nói mẫu: Food and Cooking',
    tip: 'Trả lời hai đến ba câu, thêm một lý do hoặc ví dụ.',
    part1: [
      { question: 'Do you enjoy cooking?', modelAnswer: 'Yes, I do. I usually cook dinner for my family because it helps me relax after class.', translation: 'Có. Tôi thường nấu bữa tối cho gia đình vì việc đó giúp tôi thư giãn sau giờ học.', keyVocab: ['relax after class'] },
    ],
    part2: {
      cuePrompt: 'Describe a meal that you will always remember.',
      bulletPoints: ['What you ate', 'Who you were with', 'Where you had it', 'And explain why you remember it'],
      modelAnswer: 'I would like to talk about a simple dinner that my grandmother cooked on the last evening of my summer holiday.',
      keyVocab: ['a simple dinner'],
    },
    part3: [
      { question: 'Why do some families no longer eat together?', modelAnswer: 'I think the main reason is busy schedules. Parents often work late, while children have evening classes.', translation: 'Tôi nghĩ lý do chính là lịch trình bận rộn. Bố mẹ thường làm về muộn, còn con cái có lớp học buổi tối.', keyVocab: ['busy schedules'] },
    ],
  },
  writing: {
    skill: 'writing',
    title: 'Đề viết mẫu: Homework',
    taskType: 'Task 2',
    prompt: 'Some people think that schools should stop giving homework. To what extent do you agree or disagree?',
    sample: 'It is sometimes argued that homework should no longer be part of school life. I partly agree with this view.\n\nOn the one hand, long hours of homework leave children with little time to rest.',
    keyVocab: ['be part of school life', 'partly agree with this view'],
  },
}

const RULES: Record<FileKind, string[]> = {
  listening: [
    '"form": 8 câu nghe rồi điền. "spokenText" là lời được đọc lên và phải chứa đúng "answer"; "answer" chỉ gồm 1 đến 3 từ hoặc một con số; "question" là lời người hỏi.',
    'Khi đánh vần tên, viết các chữ cái cách nhau bằng dấu chấm, ví dụ "P. A. R. K. E. R."',
    '"long": 1 đoạn nghe dài, "lines" có tổng 200 đến 300 từ, mỗi phần tử là một lượt nói; người thứ hai thì thêm "second": true. Bài nói một người thì bỏ "second".',
    'Câu hỏi của "long": 5 câu, theo đúng thứ tự trong bài, trộn trắc nghiệm ("options" có 3 lựa chọn, không ghi A, B, C ở đầu; "correct" là chữ cái) và điền từ ("statement" có một chỗ trống ___, "answers" tối đa 3 từ). Không dùng True / False.',
    '"quote" bắt buộc: chép nguyên văn trọn một câu trong "lines" có chứa đáp án.',
    '"dictation": 5 câu học thuật, mỗi câu 8 đến 18 từ, "translation" là bản dịch tiếng Việt.',
    '"accent" là "UK" hoặc "US".',
  ],
  reading: [
    '"passage" dài 250 đến 400 từ, các đoạn cách nhau bằng \\n\\n.',
    '"questions": 8 câu, trộn ba dạng như ví dụ: 4 câu True / False / Not Given (có đủ cả ba đáp án), 2 câu trắc nghiệm, 2 câu điền từ.',
    'Câu trắc nghiệm: "options" có 4 lựa chọn, không ghi A, B, C, D ở đầu; "correct" là chữ cái của lựa chọn đúng, rải đều các chữ.',
    'Câu điền từ: "statement" có đúng một chỗ trống ___; "answers" là từ lấy nguyên văn trong "passage", tối đa 3 từ, thêm cách viết khác nếu có.',
    '"explanation" viết bằng tiếng Việt. "quote" chép nguyên văn một đoạn ngắn trong "passage"; câu NOT GIVEN thì bỏ "quote".',
  ],
  speaking: [
    '"part1": 4 câu hỏi, mỗi câu có "modelAnswer" 2 đến 4 câu, "translation" tiếng Việt và "keyVocab".',
    '"part2": "bulletPoints" có 4 ý, "modelAnswer" dài 180 đến 230 từ.',
    '"part3": 4 câu hỏi thảo luận về xã hội nói chung, cùng chủ đề với "part2"; "modelAnswer" 3 đến 5 câu gồm ý kiến, lý do, ví dụ.',
    'Mỗi cụm trong "keyVocab" phải xuất hiện nguyên văn trong "modelAnswer".',
  ],
  writing: [
    '"taskType" là "Task 1" hoặc "Task 2". Với Task 1, hãy ghi đầy đủ số liệu bằng chữ trong "prompt" vì đề tải lên không hiện được biểu đồ.',
    '"sample" là bài mẫu 260 đến 300 từ (Task 1: 160 đến 190 từ), các đoạn cách nhau bằng \\n\\n.',
    'Mỗi cụm trong "keyVocab" phải xuất hiện nguyên văn trong "sample".',
  ],
}

export function aiPrompt(kind: FileKind, topic = '', band = ''): string {
  return `Bạn là giáo viên IELTS. Hãy soạn một ${KIND_NAME[kind]} tiếng Anh mới${topic.trim() ? ` về: ${topic.trim()}` : ', chủ đề đời sống hoặc học thuật do bạn chọn'}.${band && ` Từ vựng và độ khó phù hợp với người học đang nhắm tới IELTS Band ${band}.`}

Chỉ trả lời bằng một khối JSON hợp lệ, không viết gì thêm. Giữ nguyên tên trường như ví dụ dưới đây, thay toàn bộ nội dung:

${JSON.stringify(SAMPLES[kind], null, 2)}

Yêu cầu:
${RULES[kind].map((r) => `- ${r}`).join('\n')}
- "title" ngắn gọn và riêng cho bài này.
- Tự soạn nội dung mới, không chép đề thi có bản quyền. Kiểm tra lại từng đáp án trước khi trả lời.`
}

export type ReviewKind = 'Writing Task 1' | 'Writing Task 2' | 'Speaking Part 1' | 'Speaking Part 2' | 'Speaking Part 3'

/** What the learner carries to an AI service to get comments on an answer. */
export function reviewPrompt(kind: ReviewKind, task: string, answer: string, band: string): string {
  const speaking = kind.startsWith('Speaking')
  const criteria = speaking
    ? ['Fluency and Coherence', 'Lexical Resource', 'Grammatical Range and Accuracy'] // no Pronunciation: only text is sent
    : [kind === 'Writing Task 1' ? 'Task Achievement' : 'Task Response', 'Coherence and Cohesion', 'Lexical Resource', 'Grammatical Range and Accuracy']
  const notes = [
    'Với mỗi tiêu chí: nêu một điểm tốt và một điểm cần sửa, trích nguyên văn câu trong bài làm chứng.',
    'Liệt kê các lỗi ngữ pháp và dùng từ: câu gốc, câu đã sửa, lý do ngắn gọn.',
    `Nêu 3 việc nên làm trước để tiến gần Band ${band}.`,
    'Nếu ước lượng band, hãy nói rõ đó chỉ là ước lượng để tham khảo.',
    ...(speaking ? ['Đây là lời nói được gõ lại thành chữ: đừng nhận xét phát âm (Pronunciation), và đừng bắt lỗi chính tả hay dấu câu.'] : []),
    ...(kind === 'Writing Task 1' ? ['Nếu đề không kèm số liệu của biểu đồ, hãy nói rõ là bạn không kiểm tra được số liệu trong bài.'] : []),
  ]
  return `Bạn là giáo viên IELTS. Hãy nhận xét bài ${kind} dưới đây bằng tiếng Việt. Mục tiêu của tôi là Band ${band}.

ĐỀ BÀI:
${task}

BÀI LÀM CỦA TÔI:
${answer}

Nhận xét theo các tiêu chí của IELTS: ${criteria.join(', ')}.
${notes.map((n) => `- ${n}`).join('\n')}`
}

/** Read JSON from a file or from an AI answer, which often wraps it in a \`\`\`json block. Throws when it is not JSON. */
export function parseJsonText(text: string): unknown {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text)
  // no code block: drop what the AI wrote before and after the object
  return JSON.parse(fenced ? fenced[1] : text.slice(Math.max(0, text.search(/[{[]/)), Math.max(text.lastIndexOf('}'), text.lastIndexOf(']')) + 1))
}
