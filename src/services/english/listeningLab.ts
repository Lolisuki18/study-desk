import { splitSentences, type SpeechPart } from '../../utils/speech'

export interface Section1Item {
  id: string
  category: 'name' | 'number' | 'postcode' | 'date' | 'price'
  label: string
  context: string
  /** the other speaker's line, played before `spokenText` */
  question: string
  spokenText: string
  answer: string
  tip: string
}

export interface SentenceDictationItem {
  id: string
  title: string
  context: string
  audioText: string
  targetText: string
  translation: string
  keyFocus: string
}

export const SECTION1_DRILLS: Section1Item[] = [
  {
    id: 's1-name-1',
    category: 'name',
    label: 'Applicant Surname',
    context: 'Can I take your family name please? Yes, it is Featherstone. Let me spell that: F - E - A - T - H - E - R - S - T - O - N - E.',
    question: 'Can I take your family name, please?',
    spokenText: 'Yes, it is Featherstone. That is spelled F. E. A. T. H. E. R. S. T. O. N. E.',
    answer: 'Featherstone',
    tip: 'Chú ý các âm dễ nhầm: E và I, A và R, H và Eight.',
  },
  {
    id: 's1-name-2',
    category: 'name',
    label: 'Guest Family Name',
    context: 'And your last name? Mackenzie, that is M - A - C - K - E - N - Z - I - E.',
    question: 'And your last name?',
    spokenText: 'My surname is Mackenzie. M. A. C. K. E. N. Z. I. E.',
    answer: 'Mackenzie',
    tip: 'Chú ý âm Mac/Mc và Z (Zed theo giọng Anh).',
  },
  {
    id: 's1-name-3',
    category: 'name',
    label: 'Street Name',
    context: 'The property address is on Blackwood Road. B - L - A - C - K - W - O - O - D.',
    question: 'Could you tell me where the property is?',
    spokenText: 'The property is located on Blackwood Road. B. L. A. C. K. W. O. O. D.',
    answer: 'Blackwood',
    tip: 'Tên đường phố thường viết hoa chữ cái đầu.',
  },
  {
    id: 's1-num-1',
    category: 'number',
    label: 'Contact Telephone',
    context: 'You can reach me on 07892 451 902.',
    question: 'What is the best number to reach you on?',
    spokenText: 'My mobile number is 0 7 8 9 2. 4 5 1. 9 0 2.',
    answer: '07892 451 902',
    tip: 'Số không thường đọc là Oh hoặc Zero. Chú ý ngắt nhịp giữa các cụm số.',
  },
  {
    id: 's1-num-2',
    category: 'number',
    label: 'Reference Number',
    context: 'Your booking reference is TR 48209.',
    question: 'Could you tell me my booking reference, please?',
    spokenText: 'Your reference number is T. R. 4. 8. 2. 0. 9.',
    answer: 'TR 48209',
    tip: 'Kết hợp chữ cái và con số, thường gặp trong mã đặt chỗ.',
  },
  {
    id: 's1-postcode-1',
    category: 'postcode',
    label: 'Delivery Postcode',
    context: 'The postal code is SW1A 1AA.',
    question: 'What is the postcode for the delivery?',
    spokenText: 'The postcode is S. W. 1. A. 1. A. A.',
    answer: 'SW1A 1AA',
    tip: 'Mã bưu chính Anh thường gồm 2 phần: ví dụ SW1A (khu vực) và 1AA (tòa nhà).',
  },
  {
    id: 's1-postcode-2',
    category: 'postcode',
    label: 'Office Postcode',
    context: 'Our Cambridge office postcode is CB2 1TN.',
    question: 'And what is the postcode of your office?',
    spokenText: 'Our office postcode is C. B. 2. 1. T. N.',
    answer: 'CB2 1TN',
    tip: 'Phân biệt rõ ràng chữ B và D, P và B khi nghe đánh vần nhanh.',
  },
  {
    id: 's1-date-1',
    category: 'date',
    label: 'Departure Date',
    context: 'We are scheduled to depart on the 14th of July.',
    question: 'When are you leaving?',
    spokenText: 'We are scheduled to depart on the fourteenth of July.',
    answer: '14th July',
    tip: 'Chấp nhận cả cách viết 14 July hoặc July 14th.',
  },
  {
    id: 's1-date-2',
    category: 'date',
    label: 'Conference Start Date',
    context: 'The international seminar begins on the 23rd of October.',
    question: 'When does the seminar start?',
    spokenText: 'The international seminar will begin on the twenty-third of October.',
    answer: '23rd October',
    tip: 'Chú ý các ngày đặc biệt như 1st, 2nd, 3rd, 21st, 22nd, 23rd.',
  },
  {
    id: 's1-price-1',
    category: 'price',
    label: 'Standard Admission Fee',
    context: 'Admission for adults is forty-five pounds and fifty pence.',
    question: 'How much is a ticket for an adult?',
    spokenText: 'The adult admission ticket costs forty-five pounds and fifty pence.',
    answer: '45.50',
    tip: 'Viết số gọn gàng, kí hiệu tiền tệ thường đã có sẵn trong đề bài.',
  },
  {
    id: 's1-price-2',
    category: 'price',
    label: 'Monthly Rental Deposit',
    context: 'The deposit required upfront is six hundred and twenty dollars.',
    question: 'How much deposit do I need to pay upfront?',
    spokenText: 'The required deposit upfront is six hundred and twenty dollars.',
    answer: '620',
    tip: 'Chú ý không viết nhầm giữa sixty (60) và sixteen (16), 620 và 602.',
  },
  {
    id: 's1-name-4',
    category: 'name',
    label: 'Driver Surname',
    context: 'The driver is Mr Whitaker. That is W. H. I. T. A. K. E. R.',
    question: 'What name should I put down for the driver?',
    spokenText: 'The driver is Mr Whitaker. That is W. H. I. T. A. K. E. R.',
    answer: 'Whitaker',
    tip: 'Tên này chỉ có một chữ T ở giữa. Nghe đánh vần đến đâu viết đến đó, đừng tự thêm chữ.',
  },
  {
    id: 's1-name-5',
    category: 'name',
    label: 'Guest House',
    context: 'I am staying at the Rosemount Guest House. Rosemount is spelled R. O. S. E. M. O. U. N. T.',
    question: 'And where are you staying at the moment?',
    spokenText: 'I am staying at the Rosemount Guest House. Rosemount is spelled R. O. S. E. M. O. U. N. T.',
    answer: 'Rosemount',
    tip: 'Tên riêng ghép từ hai từ quen thuộc nhưng vẫn viết liền.',
  },
  {
    id: 's1-name-6',
    category: 'name',
    label: 'Contact First Name',
    context: 'Of course. It is Geoffrey. G. E. O. double F. R. E. Y.',
    question: 'Could you spell your first name for me?',
    spokenText: 'Of course. It is Geoffrey. G. E. O. double F. R. E. Y.',
    answer: 'Geoffrey',
    tip: '"Double F" nghĩa là hai chữ F liền nhau. Tên này đọc giống Jeffrey nhưng viết khác.',
  },
  {
    id: 's1-num-3',
    category: 'number',
    label: 'Home Telephone',
    context: 'Yes, it is 0 1 6 3 2. 9 6 0. Double 4 7.',
    question: 'Can I take a contact number?',
    spokenText: 'Yes, it is 0 1 6 3 2. 9 6 0. Double 4 7.',
    answer: '01632 960 447',
    tip: '"Double four seven" là 447, không phải 47.',
  },
  {
    id: 's1-num-4',
    category: 'number',
    label: 'Membership Number',
    context: 'Yes. The number is M. K. 3. 0. 7. 5. 1.',
    question: 'Do you have your membership card with you?',
    spokenText: 'Yes. The number is M. K. 3. 0. 7. 5. 1.',
    answer: 'MK 30751',
    tip: 'Viết đủ cả chữ cái ở đầu mã số.',
  },
  {
    id: 's1-num-5',
    category: 'number',
    label: 'Number of Guests',
    context: 'There will be fifteen of us. Oh, sorry, sixteen. My cousin is coming too.',
    question: 'How many people will be coming to the dinner?',
    spokenText: 'There will be fifteen of us. Oh, sorry, sixteen. My cousin is coming too.',
    answer: '16',
    tip: 'Người nói tự sửa lại thông tin. Đáp án là con số nói sau cùng.',
  },
  {
    id: 's1-num-6',
    category: 'number',
    label: 'Flight Number',
    context: 'I am arriving on flight Z. X. 1. 7. 0. 6.',
    question: 'Which flight are you arriving on?',
    spokenText: 'I am arriving on flight Z. X. 1. 7. 0. 6.',
    answer: 'ZX 1706',
    tip: 'Trong giọng Anh, chữ Z đọc là "zed".',
  },
  {
    id: 's1-postcode-3',
    category: 'postcode',
    label: 'Home Postcode',
    context: 'It is B. N. 3. 7. Q. E.',
    question: 'And what is your postcode?',
    spokenText: 'It is B. N. 3. 7. Q. E.',
    answer: 'BN3 7QE',
    tip: 'Nghe kỹ B và P, N và M: các cặp này rất dễ lẫn.',
  },
  {
    id: 's1-postcode-4',
    category: 'postcode',
    label: 'Clinic Postcode',
    context: 'Yes, the clinic is at E. H. 9. 4. L. P.',
    question: 'Could you give me the postcode of the clinic?',
    spokenText: 'Yes, the clinic is at E. H. 9. 4. L. P.',
    answer: 'EH9 4LP',
    tip: 'Chữ E đọc giống "i" trong tiếng Việt, đừng viết nhầm thành I.',
  },
  {
    id: 's1-date-3',
    category: 'date',
    label: 'Interview Date',
    context: 'The interview is on the fifth of March.',
    question: 'When is the interview?',
    spokenText: 'The interview is on the fifth of March.',
    answer: '5th March',
    tip: '"Fifth" có âm f ở giữa. Đừng nhầm với "first".',
  },
  {
    id: 's1-date-4',
    category: 'date',
    label: 'Moving-in Date',
    context: 'I was hoping for the twentieth of February, but the twelfth would be even better. Yes, let us say the twelfth of February.',
    question: 'When would you like to move in?',
    spokenText: 'I was hoping for the twentieth of February, but the twelfth would be even better. Yes, let us say the twelfth of February.',
    answer: '12th February',
    tip: 'Có hai ngày được nhắc tới. Chọn ngày người nói chốt lại ở cuối. Chú ý chữ R trong February.',
  },
  {
    id: 's1-date-5',
    category: 'date',
    label: 'Course End Date',
    context: 'The course finishes on the thirtieth of November.',
    question: 'And when does the course finish?',
    spokenText: 'The course finishes on the thirtieth of November.',
    answer: '30th November',
    tip: 'Phân biệt "thirtieth" (30) với "thirteenth" (13) qua trọng âm.',
  },
  {
    id: 's1-price-3',
    category: 'price',
    label: 'Lunch Price',
    context: 'The set lunch is twelve pounds seventy-five.',
    question: 'How much is the set lunch?',
    spokenText: 'The set lunch is twelve pounds seventy-five.',
    answer: '12.75',
    tip: 'Người Anh thường bỏ chữ "pence" khi đọc giá tiền.',
  },
  {
    id: 's1-price-4',
    category: 'price',
    label: 'Weekly Rent',
    context: 'The rent is one hundred and forty pounds a week, and that includes the bills.',
    question: 'What is the rent for the room?',
    spokenText: 'The rent is one hundred and forty pounds a week, and that includes the bills.',
    answer: '140',
    tip: 'Phân biệt "forty" (40) với "fourteen" (14) qua trọng âm.',
  },
  {
    id: 's1-price-5',
    category: 'price',
    label: 'Student Ticket',
    context: 'Yes. The full price is thirty pounds, but students pay only eighteen pounds fifty.',
    question: 'Is there a discount for students?',
    spokenText: 'Yes. The full price is thirty pounds, but students pay only eighteen pounds fifty.',
    answer: '18.50',
    tip: 'Có hai mức giá. Câu hỏi về vé sinh viên nên bỏ qua giá đầy đủ.',
  },
]

export const SENTENCE_DICTATIONS: SentenceDictationItem[] = [
  {
    id: 'sd-1',
    title: 'Renewable Energy Transition',
    context: 'Academic Lecture - Environmental Science',
    audioText: 'Renewable energy sources have demonstrated substantial potential to diminish reliance on fossil fuels.',
    targetText: 'Renewable energy sources have demonstrated substantial potential to diminish reliance on fossil fuels.',
    translation: 'Các nguồn năng lượng tái tạo đã chứng minh tiềm năng to lớn trong việc giảm sự phụ thuộc vào nhiên liệu hóa thạch.',
    keyFocus: 'substantial, diminish, reliance',
  },
  {
    id: 'sd-2',
    title: 'Urban Infrastructure Planning',
    context: 'Academic Seminar - Architecture & Urban Studies',
    audioText: 'Rapid urbanization poses unprecedented challenges for municipal transportation infrastructure.',
    targetText: 'Rapid urbanization poses unprecedented challenges for municipal transportation infrastructure.',
    translation: 'Đô thị hóa nhanh chóng đặt ra những thách thức chưa từng có cho hạ tầng giao thông đô thị.',
    keyFocus: 'urbanization, unprecedented, municipal infrastructure',
  },
  {
    id: 'sd-3',
    title: 'Cognitive Development & Technology',
    context: 'Research Presentation - Psychology',
    audioText: 'Excessive screen exposure may impede cognitive development and adversely affect attention span in adolescents.',
    targetText: 'Excessive screen exposure may impede cognitive development and adversely affect attention span in adolescents.',
    translation: 'Tiếp xúc quá mức với màn hình có thể cản trở sự phát triển nhận thức và ảnh hưởng tiêu cực đến độ tập trung của thanh thiếu niên.',
    keyFocus: 'impede, cognitive, adversely, adolescents',
  },
  {
    id: 'sd-4',
    title: 'Economic Globalization Trends',
    context: 'Economics Tutorial - Macroeconomics',
    audioText: 'Technological innovation plays a pivotal role in boosting domestic productivity and international competitiveness.',
    targetText: 'Technological innovation plays a pivotal role in boosting domestic productivity and international competitiveness.',
    translation: 'Đổi mới công nghệ đóng vai trò then chốt trong việc thúc đẩy năng suất nội địa và sức cạnh tranh quốc tế.',
    keyFocus: 'pivotal role, domestic productivity, competitiveness',
  },
  {
    id: 'sd-5',
    title: 'Public Libraries',
    context: 'Câu luyện nghe chép',
    audioText: 'Public libraries offer free access to computers as well as books.',
    targetText: 'Public libraries offer free access to computers as well as books.',
    translation: 'Thư viện công cộng cho dùng miễn phí cả máy tính lẫn sách.',
    keyFocus: 'access to, as well as',
  },
  {
    id: 'sd-6',
    title: 'Healthy Habits',
    context: 'Câu luyện nghe chép',
    audioText: 'Walking for half an hour a day can improve both mood and sleep.',
    targetText: 'Walking for half an hour a day can improve both mood and sleep.',
    translation: 'Đi bộ nửa tiếng mỗi ngày có thể cải thiện cả tâm trạng lẫn giấc ngủ.',
    keyFocus: 'half an hour, improve, mood',
  },
  {
    id: 'sd-7',
    title: 'Water Supply',
    context: 'Câu luyện nghe chép',
    audioText: 'Many farmers depend on underground water during the dry season.',
    targetText: 'Many farmers depend on underground water during the dry season.',
    translation: 'Nhiều nông dân phụ thuộc vào nước ngầm trong mùa khô.',
    keyFocus: 'depend on, underground, season',
  },
  {
    id: 'sd-8',
    title: 'Course Information',
    context: 'Câu luyện nghe chép',
    audioText: 'Students are required to submit their assignments before the end of the month.',
    targetText: 'Students are required to submit their assignments before the end of the month.',
    translation: 'Sinh viên phải nộp bài tập trước cuối tháng.',
    keyFocus: 'required, submit, assignments',
  },
  {
    id: 'sd-9',
    title: 'Remote Work',
    context: 'Câu luyện nghe chép',
    audioText: 'Working from home saves travelling time, but it can also feel lonely.',
    targetText: 'Working from home saves travelling time, but it can also feel lonely.',
    translation: 'Làm việc tại nhà tiết kiệm thời gian đi lại nhưng cũng có thể thấy cô đơn.',
    keyFocus: 'travelling, lonely',
  },
  {
    id: 'sd-10',
    title: 'Museum Tour',
    context: 'Câu luyện nghe chép',
    audioText: 'The guided tour begins at a quarter past ten in the main entrance hall.',
    targetText: 'The guided tour begins at a quarter past ten in the main entrance hall.',
    translation: 'Chuyến tham quan có hướng dẫn bắt đầu lúc mười giờ mười lăm ở sảnh chính.',
    keyFocus: 'a quarter past, entrance',
  },
  {
    id: 'sd-11',
    title: 'Recycling',
    context: 'Câu luyện nghe chép',
    audioText: 'Glass can be recycled many times without losing its quality.',
    targetText: 'Glass can be recycled many times without losing its quality.',
    translation: 'Thủy tinh có thể tái chế nhiều lần mà không giảm chất lượng.',
    keyFocus: 'recycled, losing, quality',
  },
  {
    id: 'sd-12',
    title: 'Language Learning',
    context: 'Câu luyện nghe chép',
    audioText: 'Children who grow up with two languages switch between them with ease.',
    targetText: 'Children who grow up with two languages switch between them with ease.',
    translation: 'Trẻ lớn lên với hai ngôn ngữ chuyển qua lại giữa chúng một cách dễ dàng.',
    keyFocus: 'switch between, with ease',
  },
  {
    id: 'sd-13',
    title: 'Weather Report',
    context: 'Câu luyện nghe chép',
    audioText: 'Heavy rain is expected in the north, although the south will remain dry.',
    targetText: 'Heavy rain is expected in the north, although the south will remain dry.',
    translation: 'Dự báo miền bắc có mưa lớn, còn miền nam vẫn khô ráo.',
    keyFocus: 'expected, although, remain',
  },
  {
    id: 'sd-14',
    title: 'Research Methods',
    context: 'Câu luyện nghe chép',
    audioText: 'The questionnaire was completed by two hundred people from different backgrounds.',
    targetText: 'The questionnaire was completed by two hundred people from different backgrounds.',
    translation: 'Hai trăm người có hoàn cảnh khác nhau đã trả lời bảng câu hỏi.',
    keyFocus: 'questionnaire, completed, backgrounds',
  },
]

export function normalizeListeningInput(str: string): string {
  return str
    .trim()
    .toLowerCase()
    .replace(/[,.!?]/g, '')
    .replace(/\s+/g, ' ')
}

export function isSection1AnswerCorrect(typed: string, expected: string): boolean {
  const normTyped = normalizeListeningInput(typed)
  const normExpected = normalizeListeningInput(expected)

  if (normTyped === normExpected) return true

  // Also check without spaces (for postcodes/phone numbers like 'sw1a1aa' vs 'sw1a 1aa')
  const strippedTyped = normTyped.replace(/\s+/g, '')
  const strippedExpected = normExpected.replace(/\s+/g, '')
  if (strippedTyped === strippedExpected) return true

  // Dates: '14th july', '14 july', 'july 14' and 'the 14th of july' are the same answer
  if (!/^\d{1,2}(st|nd|rd|th) [a-z]+$/.test(normExpected)) return false
  const dateParts = (s: string) => s.replace(/(\d)(st|nd|rd|th)\b/g, '$1').split(' ').filter((w) => w !== 'the' && w !== 'of').sort().join(' ')
  return dateParts(normTyped) === dateParts(normExpected)
}

/** The other person's question, then the line that holds the answer. */
export const formDialogue = (item: { question?: string; spokenText: string }): SpeechPart[] => [
  ...splitSentences(item.question ?? '').map((text) => ({ text, second: true })),
  ...splitSentences(item.spokenText).map((text) => ({ text })),
]
