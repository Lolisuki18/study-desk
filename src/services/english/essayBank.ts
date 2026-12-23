import type { TaskChartData } from './writingLab'

import { fold } from '../../utils/search'

export type EssayTopic =
  | 'Education'
  | 'Technology & AI'
  | 'Environment & Climate'
  | 'Society & Culture'
  | 'Economy & Globalization'
  | 'Health & Lifestyle'

export type EssayQuestionType =
  | 'Agree or Disagree'
  | 'Discuss Both Views'
  | 'Problem & Solution'
  | 'Advantages & Disadvantages'
  | 'Bar / Line Chart'

export interface ModelEssay {
  id: string
  taskType: 'Task 1' | 'Task 2'
  topic: EssayTopic
  questionType: EssayQuestionType
  title: string
  prompt: string
  chart?: TaskChartData
  wordCount: number
  essay: string
  vietnameseTranslation: string
  examinerCriteria: {
    tr: string // Task Response
    cc: string // Coherence & Cohesion
    lr: string // Lexical Resource
    gra: string // Grammatical Range & Accuracy
  }
  keyCollocations: { phrase: string; meaningVi: string }[]
  structuralTakeaways: string[]
}

export const ESSAY_BANK: ModelEssay[] = [
  {
    id: 'essay-task2-ai-workplace',
    taskType: 'Task 2',
    topic: 'Technology & AI',
    questionType: 'Discuss Both Views',
    title: 'Artificial Intelligence & The Future of Human Employment',
    prompt:
      'Some people believe that artificial intelligence will eliminate millions of jobs and destabilize the economy, while others argue it will foster innovation and create more fulfilling career opportunities. Discuss both views and give your own opinion.',
    wordCount: 264,
    essay: `The proliferation of artificial intelligence into the modern workforce has elicited widespread apprehension alongside optimistic anticipation. While detractors caution that algorithmic automation could precipitate unprecedented waves of unemployment, proponents contend that technological disruption historically catalyzes novel economic frontiers. In my view, although robotic and digital automation will inevitably render certain repetitive occupations obsolete, it will ultimately generate high-value professions and amplify human productivity.

On the one hand, justifiable anxiety surrounds the displacement of low-skilled and administrative labor. Machine learning models and automated assembly lines have already begun superseding human workers in routine data processing, telemarketing, and manufacturing. Unlike prior mechanical revolutions, cognitive automation now threatens white-collar vocations, such as financial analysis and paralegal research. Consequently, without proactive government-funded reskilling initiatives, marginalized demographics may experience prolonged socioeconomic disenfranchisement. This transition therefore cannot be treated as a purely private matter between companies and their staff.

On the other hand, technological progress functions as an indispensable catalyst for employment diversification. Historically, the advent of computing eradicated manual bookkeeping but spawned massive software, cybersecurity, and digital marketing ecosystems. Similarly, AI implementation liberates professionals from tedious administrative overhead, empowering them to focus on creative synthesis, ethical governance, and complex strategic negotiation—domains where human empathy and critical discernment remain unassailable. Furthermore, entirely new specialized industries, including prompt engineering and robotic maintenance, are burgeoning rapidly.

In conclusion, while the transitional phase will pose acute socioeconomic friction for displaced workers, artificial intelligence is far from a harbinger of universal redundancy. If governments prioritize lifelong retraining curricula, this technological leap will usher in an era of enhanced professional fulfillment and societal prosperity.`,
    vietnameseTranslation:
      'Sự phổ biến của trí tuệ nhân tạo trong lực lượng lao động hiện đại đã làm dấy lên sự lo ngại rộng khắp bên cạnh những kỳ vọng lạc quan. Trong khi những người chỉ trích cảnh báo rằng tự động hóa bằng thuật toán có thể gây ra những làn sóng thất nghiệp chưa từng có, những người ủng hộ lại lập luận rằng sự đột phá công nghệ trong lịch sử luôn thúc đẩy những lĩnh vực kinh tế mới. Theo quan điểm của tôi, mặc dù robot và tự động hóa số chắc chắn sẽ khiến một số công việc lặp đi lặp lại trở nên lỗi thời, cuối cùng nó sẽ tạo ra những nghề nghiệp có giá trị cao và nâng cao năng suất của con người.\n\nMột mặt, nỗi lo về việc lao động kỹ năng thấp và lao động hành chính bị thay thế là có cơ sở. Các mô hình học máy và dây chuyền lắp ráp tự động đã bắt đầu thay thế con người trong xử lý dữ liệu thường nhật, tiếp thị qua điện thoại và sản xuất. Khác với các cuộc cách mạng cơ khí trước đây, tự động hóa nhận thức giờ còn đe dọa cả công việc văn phòng như phân tích tài chính và nghiên cứu pháp lý. Do đó, nếu chính phủ không chủ động tài trợ các chương trình đào tạo lại, những nhóm yếu thế có thể chịu thiệt thòi kinh tế xã hội kéo dài. Vì vậy, không thể coi giai đoạn chuyển tiếp này chỉ là chuyện riêng giữa công ty và nhân viên.\n\nMặt khác, tiến bộ công nghệ là chất xúc tác không thể thiếu cho sự đa dạng hóa việc làm. Trong lịch sử, sự ra đời của máy tính đã xóa bỏ việc ghi sổ thủ công nhưng lại sinh ra cả hệ sinh thái phần mềm, an ninh mạng và tiếp thị số khổng lồ. Tương tự, việc ứng dụng AI giải phóng người lao động khỏi những việc hành chính tẻ nhạt, giúp họ tập trung vào tổng hợp sáng tạo, quản trị có đạo đức và đàm phán chiến lược phức tạp - những lĩnh vực mà sự đồng cảm và óc phán đoán của con người vẫn không thể bị thay thế. Hơn nữa, những ngành chuyên môn hoàn toàn mới như kỹ thuật viết câu lệnh cho AI và bảo trì robot đang nở rộ nhanh chóng.\n\nTóm lại, dù giai đoạn chuyển tiếp sẽ gây ra những xáo trộn kinh tế xã hội gay gắt cho người lao động bị thay thế, trí tuệ nhân tạo hoàn toàn không phải là điềm báo của sự dư thừa lao động toàn diện. Nếu các chính phủ ưu tiên chương trình đào tạo lại suốt đời, bước nhảy vọt công nghệ này sẽ mở ra một kỷ nguyên nghề nghiệp mãn nguyện hơn và xã hội thịnh vượng hơn.',
    examinerCriteria: {
      tr: 'Luận điểm hai chiều được phân tích cân bằng và kết luận thể hiện quan điểm rõ ràng xuyên suốt bài viết.',
      cc: 'Liên kết ý chặt chẽ với các từ nối học thuật (On the one hand, Consequently, On the other hand, Similarly).',
      lr: 'Từ vựng nâng cao: algorithmic automation, precipitate unprecedented waves, socioeconomic disenfranchisement, unassailable, harbinger of universal redundancy.',
      gra: 'Sử dụng đa dạng mệnh đề quan hệ, thể bị động học thuật và câu đảo ngữ điều kiện.',
    },
    keyCollocations: [
      { phrase: 'algorithmic automation', meaningVi: 'tự động hóa bằng thuật toán' },
      { phrase: 'precipitate waves of unemployment', meaningVi: 'gây ra các đợt sóng thất nghiệp' },
      { phrase: 'socioeconomic disenfranchisement', meaningVi: 'sự thiệt thòi về kinh tế xã hội' },
      { phrase: 'indispensable catalyst', meaningVi: 'chất xúc tác không thể thiếu' },
      { phrase: 'harbinger of universal redundancy', meaningVi: 'điềm báo của sự dư thừa lao động toàn diện' },
    ],
    structuralTakeaways: [
      'Mở bài: Paraphrase đề thi -> Nêu 2 luồng quan điểm -> Đưa ra Thesis Statement rõ ràng.',
      'Thân bài 1: Phân tích mặt tiêu cực/nguy cơ mất việc làm với dẫn chứng cụ thể từ văn phòng tới nhà máy.',
      'Thân bài 2: Phân tích mặt tích cực/cơ hội mới và vai trò không thể thay thế của con người về mặt cảm xúc.',
      'Kết bài: Khẳng định lại quan điểm tổng thể và đề xuất giải pháp đào tạo lại kỹ năng cho xã hội.',
    ],
  },
  {
    id: 'essay-task2-higher-education',
    taskType: 'Task 2',
    topic: 'Education',
    questionType: 'Agree or Disagree',
    title: 'University Tuition Fees & Free Tertiary Education',
    prompt:
      'Some people believe that tertiary education should be fully funded by the state for all citizens, regardless of their financial background. To what extent do you agree or disagree?',
    wordCount: 268,
    essay: `The proposition that higher education ought to be universally accessible free of charge has ignited intense pedagogical and fiscal debates. While proponents highlight that tuition-free tertiary education promotes social mobility and equal opportunities, I predominantly disagree with state-funded universal waivers because it imposes an unsustainable fiscal burden on taxpayers and compromises academic quality.

Admittedly, eliminating tuition barriers provides underprivileged scholars with an egalitarian pathway to professional advancement. Talented individuals from impoverished socio-economic strata are frequently deterred by exorbitant tuition debts, which perpetuates generational wealth disparities. By granting tuition exemptions, governments can unleash dormant intellectual capital and cultivate a meritocratic knowledge-based economy.

Nevertheless, universal state funding entails severe economic repercussions. Universities require colossal capital expenditures for cutting-edge laboratories, digital libraries, and competitive professorial salaries. If the government shoulders these expenses entirely, it inevitably necessitates substantial taxation hikes or the reallocation of public revenues away from essential sectors like healthcare and public transit. Furthermore, when degrees become entirely costless, graduation rates often drop due to perceived lack of personal financial accountability.

A more pragmatic alternative lies in means-tested scholarship frameworks. Rather than subsidizing affluent households that are fully capable of financing their education, public expenditure should be channeled specifically towards targeted bursaries and income-contingent student loans. Under such a system, nobody with genuine ability would be turned away for lack of money, while the cost to taxpayers would remain manageable. This approach reconciles educational equity with fiscal prudence.

In conclusion, although the concept of universal free higher education possesses noble egalitarian ideals, it is practically unviable. Governments should instead implement targeted bursaries to empower underprivileged talent without compromising macroeconomic stability.`,
    vietnameseTranslation:
      'Quan điểm cho rằng giáo dục đại học nên được miễn phí cho tất cả mọi người đã thổi bùng những cuộc tranh luận gay gắt về giáo dục và ngân sách. Trong khi những người ủng hộ nhấn mạnh rằng giáo dục đại học miễn học phí thúc đẩy sự dịch chuyển xã hội và cơ hội bình đẳng, tôi phần lớn không đồng tình với việc nhà nước miễn học phí cho tất cả, vì nó đặt gánh nặng tài khóa không thể duy trì lên người đóng thuế và làm giảm chất lượng đào tạo.\n\nPhải thừa nhận rằng xóa bỏ rào cản học phí mở ra cho sinh viên khó khăn một con đường bình đẳng để thăng tiến nghề nghiệp. Những người tài năng từ tầng lớp nghèo thường bị cản bước bởi các khoản nợ học phí cắt cổ, khiến chênh lệch giàu nghèo kéo dài qua nhiều thế hệ. Bằng cách miễn học phí, chính phủ có thể giải phóng nguồn vốn trí tuệ đang bị bỏ quên và xây dựng một nền kinh tế tri thức trọng dụng nhân tài.\n\nTuy nhiên, việc nhà nước chi trả toàn bộ kéo theo những hệ quả kinh tế nghiêm trọng. Các trường đại học cần những khoản đầu tư khổng lồ cho phòng thí nghiệm hiện đại, thư viện số và mức lương giảng viên cạnh tranh. Nếu chính phủ gánh hết các chi phí này, tất yếu phải tăng thuế đáng kể hoặc rút ngân sách khỏi các lĩnh vực thiết yếu như y tế và giao thông công cộng. Hơn nữa, khi bằng cấp hoàn toàn miễn phí, tỷ lệ tốt nghiệp thường giảm vì người học cảm thấy không có trách nhiệm tài chính cá nhân.\n\nMột lựa chọn thực tế hơn là các chương trình học bổng xét theo gia cảnh. Thay vì trợ cấp cho những gia đình khá giả hoàn toàn đủ khả năng chi trả việc học, chi tiêu công nên được dồn vào các suất học bổng có mục tiêu và các khoản vay sinh viên hoàn trả theo thu nhập. Với cơ chế như vậy, không ai có năng lực thật sự bị từ chối vì thiếu tiền, còn chi phí đối với người đóng thuế vẫn ở mức chấp nhận được. Cách làm này dung hòa công bằng giáo dục với sự thận trọng về ngân sách.\n\nTóm lại, mặc dù ý tưởng giáo dục đại học miễn phí cho tất cả mang lý tưởng bình đẳng cao đẹp, nó không khả thi trong thực tế. Thay vào đó, các chính phủ nên triển khai học bổng có mục tiêu để nâng đỡ những tài năng khó khăn mà không làm tổn hại sự ổn định kinh tế vĩ mô.',
    examinerCriteria: {
      tr: 'Giải quyết triệt để đề bài Agree or Disagree với lập trường "predominantly disagree" dứt khoát từ mở bài đến kết bài.',
      cc: 'Luận điểm phản biện được sắp xếp logic: thừa nhận mặt tích cực (Admittedly) trước khi bác bỏ bằng hệ quả kinh tế (Nevertheless).',
      lr: 'Các cụm từ nâng cao: egalitarian pathway, exorbitant tuition debts, dormant intellectual capital, fiscal prudence, macroeconomic stability.',
      gra: 'Cấu trúc phức hợp, sử dụng mệnh đề rút gọn và danh từ hóa điêu luyện.',
    },
    keyCollocations: [
      { phrase: 'egalitarian pathway', meaningVi: 'con đường mang tính bình đẳng xã hội' },
      { phrase: 'exorbitant tuition debts', meaningVi: 'khoản nợ học phí cắt cổ' },
      { phrase: 'dormant intellectual capital', meaningVi: 'nguồn vốn trí tuệ đang bị bỏ quên' },
      { phrase: 'fiscal prudence', meaningVi: 'sự thận trọng về mặt tài khóa/ngân sách' },
      { phrase: 'macroeconomic stability', meaningVi: 'sự ổn định kinh tế vĩ mô' },
    ],
    structuralTakeaways: [
      'Mở bài: Nêu vấn đề học phí -> Đưa ra lập trường rõ ràng: predominantly disagree.',
      'Thân bài 1: Nhượng bộ (Admittedly) thừa nhận lợi ích của việc giúp sinh viên nghèo.',
      'Thân bài 2: Phản biện (Nevertheless) nêu ra gánh nặng thuế và suy giảm cơ sở vật chất.',
      'Thân bài 3: Đề xuất giải pháp cân bằng (Pragmatic alternative) - cấp học bổng theo gia cảnh (means-tested).',
      'Kết bài: Khẳng định lại sự cần thiết của giải pháp học bổng có mục tiêu.',
    ],
  },
  {
    id: 'essay-task1-energy-transition',
    taskType: 'Task 1',
    topic: 'Environment & Climate',
    questionType: 'Bar / Line Chart',
    title: 'European Renewable Energy Consumption (2000-2020)',
    prompt:
      'The graph below compares the percentage of total electricity consumed from renewable sources in four European countries between 2000 and 2020. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
    // agrees with every figure of the essay; the years between are made up
    chart: {
      type: 'line',
      title: 'Electricity consumed from renewable sources',
      unit: '% of all electricity',
      step: 20,
      categories: ['2000', '2005', '2010', '2015', '2020'],
      series: [
        { name: 'Denmark', values: [28, 35, 43, 51, 58] },
        { name: 'Germany', values: [10, 17, 25, 33, 40] },
        { name: 'Spain', values: [14, 20, 27, 34, 38] },
        { name: 'UK', values: [2, 4, 7, 22, 36] },
      ],
    },
    wordCount: 167,
    essay: `The line graph delineates the proportion of electricity consumption derived from renewable energy resources across four European nations—namely Denmark, Germany, Spain, and the United Kingdom—over a twenty-year period starting from 2000.

Overall, it is immediately apparent that all four countries witnessed sustained upward trajectories in clean energy reliance throughout the timeframe. Denmark maintained an unassailable supremacy in renewable consumption, whereas the United Kingdom registered the most dramatic acceleration despite initiating from the lowest baseline.

In 2000, Denmark was the clear front-runner, generating approximately 28% of its power renewably, before ascending steadily to reach nearly 58% by 2020. Germany and Spain displayed closely parallel trajectories: both began around 10% to 14% and climbed steadily to plateau around 40% and 38% respectively.

Conversely, the United Kingdom recorded a negligible renewable share of less than 3% in 2000. However, propelled by massive offshore wind infrastructure investments, British green electricity generation surged precipitously after 2010, culminating at approximately 36% in 2020 and effectively bridging the historical deficit with Spain.`,
    vietnameseTranslation:
      'Biểu đồ đường miêu tả tỷ lệ tiêu thụ điện năng có nguồn gốc từ năng lượng tái tạo ở bốn quốc gia châu Âu gồm Đan Mạch, Đức, Tây Ban Nha và Vương quốc Anh trong vòng 20 năm từ năm 2000.\n\nNhìn chung, có thể thấy ngay rằng cả bốn nước đều có xu hướng tăng bền vững trong việc sử dụng năng lượng sạch suốt giai đoạn này. Đan Mạch giữ vị thế dẫn đầu tuyệt đối về tiêu thụ năng lượng tái tạo, còn Vương quốc Anh tăng tốc mạnh nhất dù xuất phát từ mức thấp nhất.\n\nNăm 2000, Đan Mạch dẫn đầu rõ rệt khi khoảng 28% điện năng đến từ nguồn tái tạo, rồi tăng đều đến gần 58% vào năm 2020. Đức và Tây Ban Nha có quỹ đạo gần như song song: cả hai bắt đầu ở khoảng 10% đến 14%, tăng đều rồi ổn định quanh mức lần lượt 40% và 38%.\n\nNgược lại, Vương quốc Anh có tỷ lệ tái tạo không đáng kể, dưới 3% vào năm 2000. Tuy nhiên, nhờ các khoản đầu tư lớn vào hạ tầng điện gió ngoài khơi, sản lượng điện xanh của Anh tăng vọt sau năm 2010, đạt khoảng 36% vào năm 2020 và gần như thu hẹp hẳn khoảng cách trước đây với Tây Ban Nha.',
    examinerCriteria: {
      tr: 'Tổng quan (Overview) xuất sắc với 2 đặc điểm then chốt: xu hướng tăng chung và Đan Mạch luôn dẫn đầu trong khi Anh tăng trưởng mạnh nhất.',
      cc: 'Báo cáo số liệu được nhóm hợp lý: nhóm Đan Mạch, Đức, Tây Ban Nha ở thân bài 1 và nhóm đột phá (Anh) ở thân bài 2.',
      lr: 'Ngôn ngữ miêu tả biểu đồ: sustained upward trajectories, unassailable supremacy, parallel trajectories, negligible share, surged precipitously.',
      gra: 'Mệnh đề phức, câu nối phụ gia và sử dụng linh hoạt các mốc thời gian.',
    },
    keyCollocations: [
      { phrase: 'sustained upward trajectories', meaningVi: 'quỹ đạo tăng trưởng bền vững' },
      { phrase: 'unassailable supremacy', meaningVi: 'vị thế dẫn đầu tuyệt đối không thể xô đổ' },
      { phrase: 'parallel trajectories', meaningVi: 'các quỹ đạo diễn biến song song' },
      { phrase: 'negligible share', meaningVi: 'tỷ lệ không đáng kể' },
      { phrase: 'surged precipitously', meaningVi: 'tăng vọt đột biến' },
    ],
    structuralTakeaways: [
      'Mở bài: Paraphrase đề bài mẫu mực (delineates the proportion of electricity consumption derived from...).',
      'Overview: Bắt buộc nêu được 2 điểm: Xu hướng chung của cả 4 nước + Nước cao nhất/tăng mạnh nhất.',
      'Thân bài 1: Chi tiết nước dẫn đầu và các nước có xu hướng giống nhau (Đan Mạch, Đức, Tây Ban Nha).',
      'Thân bài 2: Chi tiết nước có sự khác biệt hoặc bứt phá đột biến (Vương quốc Anh).',
    ],
  },
]

export function filterEssays(filters: {
  taskType?: string
  topic?: string
  query?: string
}): ModelEssay[] {
  return ESSAY_BANK.filter((essay) => {
    if (filters.taskType && filters.taskType !== 'All' && essay.taskType !== filters.taskType) {
      return false
    }
    if (filters.topic && filters.topic !== 'All' && essay.topic !== filters.topic) {
      return false
    }
    if (filters.query && filters.query.trim()) {
      const q = filters.query.toLowerCase().trim()
      const match =
        essay.title.toLowerCase().includes(q) ||
        essay.prompt.toLowerCase().includes(q) ||
        essay.essay.toLowerCase().includes(q) ||
        essay.keyCollocations.some((c) => c.phrase.toLowerCase().includes(q) || fold(c.meaningVi).includes(fold(q)))
      if (!match) return false
    }
    return true
  })
}
