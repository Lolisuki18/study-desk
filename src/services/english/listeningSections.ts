import type { SpeechPart } from '../../utils/speech'
import type { ReadingQuestion } from './readingLab'

/** A longer recording with several questions. Written for this app: people, places and figures are made up. */
export interface ListeningSection {
  id: string
  title: string
  kind: string
  accent: 'UK' | 'US'
  /** one entry per turn; `second` marks the other speaker of a dialogue */
  lines: SpeechPart[]
  /** multiple choice or a gap. `referenceQuote` is whole sentences of one turn: a wrong answer is reviewed by listening to them again. */
  questions: ReadingQuestion[]
}

export const LISTENING_SECTIONS: ListeningSection[] = [
  {
    id: 'ls-farm',
    title: 'Welcome to Millbrook Farm',
    kind: 'Bài nói của hướng dẫn viên',
    accent: 'UK',
    lines: [
      {
        text: 'Good morning, everyone, and welcome to Millbrook Farm. My name is Helen, and I will be showing you around today. The farm was started by a group of teachers who wanted city children to see where their food comes from. These days it is run almost entirely by volunteers, and it is open to visitors of all ages.',
      },
      {
        text: 'Let me tell you about the plan for this morning. We will begin in the vegetable garden, which is just behind the car park. After that we will walk down to the lake to feed the ducks. Normally we visit the horses next, but they are being checked by the vet today, so we will go to the bakery instead. You will be able to try some bread straight from the oven.',
      },
      {
        text: 'There are just a few rules. Please keep all the gates closed, because the sheep are very good at escaping. You may take photographs anywhere on the farm, but please do not use a flash near the animals. And if you have brought your own lunch, you can eat it in the old barn, where there are plenty of tables.',
      },
      {
        text: 'Finally, the shop closes at four o\'clock. Most people buy our honey, but I would recommend the apple juice, which is made here every autumn. Right, if everybody is ready, please follow me.',
      },
    ],
    questions: [
      {
        id: 'q1',
        statement: 'Who started the farm?',
        correct: 'B',
        options: ['A group of farmers', 'A group of teachers', 'The city council'],
        explanation: 'Helen nói trang trại do một nhóm giáo viên lập ra. "Volunteers" là những người điều hành hiện nay.',
        referenceQuote: 'The farm was started by a group of teachers who wanted city children to see where their food comes from.',
      },
      {
        id: 'q2',
        statement: 'Why will the group not see the horses today?',
        correct: 'A',
        options: ['A vet is examining them', 'They have been moved to another farm', 'The path to them is closed'],
        explanation: 'Bình thường đoàn sẽ xem ngựa, nhưng hôm nay bác sĩ thú y đang kiểm tra chúng nên đoàn sang tiệm bánh.',
        referenceQuote: 'Normally we visit the horses next, but they are being checked by the vet today, so we will go to the bakery instead.',
      },
      {
        id: 'q3',
        statement: 'Visitors must keep all the ___ closed.',
        correct: 'gates',
        answers: ['gates'],
        explanation: 'Phải đóng cổng vì cừu rất hay trốn ra. Nhớ viết số nhiều: gates.',
        referenceQuote: 'Please keep all the gates closed, because the sheep are very good at escaping.',
      },
      {
        id: 'q4',
        statement: 'Visitors can eat their own lunch in the old ___.',
        correct: 'barn',
        answers: ['barn'],
        explanation: 'Ai mang theo đồ ăn trưa có thể ăn trong nhà kho cũ (old barn).',
        referenceQuote: 'And if you have brought your own lunch, you can eat it in the old barn, where there are plenty of tables.',
      },
      {
        id: 'q5',
        statement: 'Which product does Helen recommend?',
        correct: 'C',
        options: ['The bread', 'The honey', 'The apple juice'],
        explanation: 'Phần lớn khách mua mật ong, nhưng món Helen khuyên mua là nước táo. Chú ý từ "but".',
        referenceQuote: 'Most people buy our honey, but I would recommend the apple juice, which is made here every autumn.',
      },
    ],
  },
  {
    id: 'ls-waste',
    title: 'A Project on Food Waste',
    kind: 'Hai sinh viên bàn bài tập nhóm',
    accent: 'UK',
    lines: [
      { text: 'Hi, Daniel. Shall we go through our project on food waste? The presentation is only two weeks away.' },
      { text: 'Yes, good idea. I have been reading about supermarkets, but honestly there is far too much information. I think we should choose something smaller.', second: true },
      { text: 'I agree. What about the university canteen? We could see how much food is thrown away there each day.' },
      { text: 'That would work. We could ask the staff for their records.', second: true },
      { text: 'I already asked, and unfortunately they do not keep any. The manager said we are welcome to weigh the leftovers ourselves, though.' },
      { text: 'Really? That is even better, because we will have our own data. We will need some scales. Can we borrow them from the science department?', second: true },
      { text: 'I will ask them this afternoon. We should also find out why people leave food. I was thinking of a questionnaire.' },
      { text: 'Hmm, people hardly ever fill those in. I would rather do short interviews at the exit. Five minutes each would be enough.', second: true },
      { text: 'All right, interviews it is. And how shall we present the results? Slides again?' },
      { text: 'Everybody does slides. Let us make a poster this time. The tutor said she would like to see something different.', second: true },
      { text: 'Fine with me. So I will get the scales, and you can write the questions. Could you send them to me by Thursday?' },
      { text: 'Thursday is difficult, because I have a chemistry test. I will do it on Friday morning.', second: true },
    ],
    questions: [
      {
        id: 'q1',
        statement: 'Why does Daniel not want to study supermarkets?',
        correct: 'B',
        options: ['There is too little information', 'The topic is too big', 'Another group has chosen it'],
        explanation: 'Daniel nói có quá nhiều thông tin và muốn chọn đề tài nhỏ hơn.',
        referenceQuote: 'I have been reading about supermarkets, but honestly there is far too much information. I think we should choose something smaller.',
      },
      {
        id: 'q2',
        statement: 'What did the canteen manager allow the students to do?',
        correct: 'C',
        options: ['Read the old records', 'Work in the kitchen', 'Weigh the leftover food'],
        explanation: 'Căng tin không lưu số liệu, nhưng người quản lý cho phép hai bạn tự cân thức ăn thừa.',
        referenceQuote: 'The manager said we are welcome to weigh the leftovers ourselves, though.',
      },
      {
        id: 'q3',
        statement: 'They will collect opinions by doing short ___.',
        correct: 'interviews',
        answers: ['interviews'],
        explanation: 'Ý đầu tiên là bảng hỏi (questionnaire), nhưng hai bạn chốt phỏng vấn ngắn ở lối ra.',
        referenceQuote: 'I would rather do short interviews at the exit.',
      },
      {
        id: 'q4',
        statement: 'The results will be shown on a ___.',
        correct: 'poster',
        answers: ['poster'],
        explanation: 'Daniel không muốn dùng slide mà đề nghị làm một tấm áp phích.',
        referenceQuote: 'Let us make a poster this time.',
      },
      {
        id: 'q5',
        statement: 'When will Daniel send the questions?',
        correct: 'B',
        options: ['On Thursday', 'On Friday', 'In two weeks'],
        explanation: 'Thứ Năm Daniel có bài kiểm tra hóa nên hẹn sáng thứ Sáu.',
        referenceQuote: 'Thursday is difficult, because I have a chemistry test. I will do it on Friday morning.',
      },
    ],
  },
  {
    id: 'ls-trees',
    title: 'Trees in the City',
    kind: 'Bài giảng',
    accent: 'US',
    lines: [
      {
        text: 'In today\'s lecture I want to look at the role of trees in cities. On a hot summer day, the centre of a large city is often warmer than the countryside around it. This happens mainly because dark surfaces, such as roads and roofs, absorb heat during the day and release it slowly at night.',
      },
      {
        text: 'Trees help in two ways. The first is obvious: they provide shade, so the ground beneath them stays cooler. The second is less visible. Water moves up from the roots and evaporates from the leaves, and this process cools the surrounding air.',
      },
      {
        text: 'However, life in a city is hard for a tree. People often assume that air pollution is the biggest problem, but in many streets the real difficulty is the soil. It is pressed so hard by traffic and buildings that roots cannot find enough air or water. For this reason, many young trees die in the first few years after planting.',
      },
      {
        text: 'So what can planners do? One answer is to choose a mixture of species. If a street has only one kind of tree, a single disease can destroy all of them. Another is to involve local residents. When neighbours agree to water a new tree, it is much more likely to survive.',
      },
      {
        text: 'Next week we will compare the costs of planting trees with the money they can save, for example on air conditioning. Please read chapter six before then.',
      },
    ],
    questions: [
      {
        id: 'q1',
        statement: 'City centres are warmer mainly because of',
        correct: 'A',
        options: ['dark surfaces', 'heavy traffic', 'tall buildings'],
        explanation: 'Bề mặt tối màu như đường và mái nhà hấp thụ nhiệt ban ngày rồi tỏa ra từ từ vào ban đêm.',
        referenceQuote: 'This happens mainly because dark surfaces, such as roads and roofs, absorb heat during the day and release it slowly at night.',
      },
      {
        id: 'q2',
        statement: 'The air is cooled when water evaporates from the ___ of a tree.',
        correct: 'leaves',
        answers: ['leaves'],
        explanation: 'Nước đi từ rễ lên và bay hơi từ lá. Số nhiều của leaf là leaves.',
        referenceQuote: 'Water moves up from the roots and evaporates from the leaves, and this process cools the surrounding air.',
      },
      {
        id: 'q3',
        statement: 'According to the speaker, what is the main problem for many street trees?',
        correct: 'C',
        options: ['Air pollution', 'A lack of sunlight', 'The condition of the soil'],
        explanation: 'Nhiều người nghĩ là ô nhiễm không khí, nhưng người nói khẳng định khó khăn thật sự nằm ở đất.',
        referenceQuote: 'People often assume that air pollution is the biggest problem, but in many streets the real difficulty is the soil.',
      },
      {
        id: 'q4',
        statement: 'A street with only one kind of tree can lose all of them to a single ___.',
        correct: 'disease',
        answers: ['disease'],
        explanation: 'Trồng nhiều loài khác nhau giúp tránh việc một loại bệnh làm chết hết cây.',
        referenceQuote: 'If a street has only one kind of tree, a single disease can destroy all of them.',
      },
      {
        id: 'q5',
        statement: 'A new tree is more likely to survive when',
        correct: 'B',
        options: ['it is planted in a park', 'neighbours water it', 'experts visit it every week'],
        explanation: 'Khi hàng xóm đồng ý tưới nước, cây mới trồng có nhiều khả năng sống hơn.',
        referenceQuote: 'When neighbours agree to water a new tree, it is much more likely to survive.',
      },
    ],
  },
  {
    id: 'ls-volunteer',
    title: 'Volunteering at the Museum',
    kind: 'Hội thoại hỏi thông tin',
    accent: 'US',
    lines: [
      { text: 'Hello, Riverside Museum. How can I help you?', second: true },
      { text: 'Hi. I saw on your website that you are looking for volunteers. Are there still any places?' },
      { text: 'Yes, there are. The gift shop is full at the moment, but we need people for the children\'s workshops and in the garden.', second: true },
      { text: 'The workshops sound great. I am training to be a primary school teacher, so it would be good practice.' },
      { text: 'Wonderful. The workshops are on Saturday mornings, from nine thirty until noon. Would that suit you?', second: true },
      { text: 'Yes, Saturdays are fine. I work in a restaurant, but only in the evenings. Do I need any experience?' },
      { text: 'No, experience is not necessary. We do ask everyone to attend a training day first. The next one is at the beginning of May.', second: true },
      { text: 'That is no problem. Is there anything I should bring with me?' },
      { text: 'Just a photograph, please. We need it for your name badge. We give you a uniform and lunch.', second: true },
      { text: 'Lunch as well? That is very kind. And is there parking at the museum?' },
      { text: 'I am afraid not. Most of our volunteers come by bus, because the stop is right outside the entrance. We do pay for your ticket.', second: true },
      { text: 'Perfect. How do I apply?' },
      { text: 'There is a short form on our website. Please fill it in by the end of this week, and we will send you an email.', second: true },
    ],
    questions: [
      {
        id: 'q1',
        statement: 'Where are volunteers NOT needed at the moment?',
        correct: 'A',
        options: ['In the gift shop', 'In the garden', 'In the children\'s workshops'],
        explanation: 'Cửa hàng quà tặng đã đủ người. Hai nơi còn lại vẫn cần tình nguyện viên.',
        referenceQuote: 'The gift shop is full at the moment, but we need people for the children\'s workshops and in the garden.',
      },
      {
        id: 'q2',
        statement: 'The caller is training to be a',
        correct: 'C',
        options: ['chef', 'museum guide', 'teacher'],
        explanation: 'Người gọi đang học để làm giáo viên tiểu học. Nhà hàng chỉ là việc làm thêm buổi tối.',
        referenceQuote: 'I am training to be a primary school teacher, so it would be good practice.',
      },
      {
        id: 'q3',
        statement: 'Before starting, every volunteer has to attend a ___ day.',
        correct: 'training',
        answers: ['training'],
        explanation: 'Không cần kinh nghiệm nhưng ai cũng phải dự một ngày tập huấn trước.',
        referenceQuote: 'We do ask everyone to attend a training day first.',
      },
      {
        id: 'q4',
        statement: 'The caller should bring a ___.',
        correct: 'photograph',
        answers: ['photograph', 'photo'],
        explanation: 'Cần một tấm ảnh để làm thẻ tên. Đồng phục và bữa trưa do bảo tàng lo.',
        referenceQuote: 'Just a photograph, please.',
      },
      {
        id: 'q5',
        statement: 'What does the museum say about travel?',
        correct: 'B',
        options: ['Parking is free for volunteers', 'It pays for bus tickets', 'The bus stop is a long walk away'],
        explanation: 'Bảo tàng không có chỗ đậu xe, nhưng trả tiền vé xe buýt cho tình nguyện viên.',
        referenceQuote: 'Most of our volunteers come by bus, because the stop is right outside the entrance. We do pay for your ticket.',
      },
    ],
  },
]
