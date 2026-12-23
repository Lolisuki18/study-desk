export interface ForecastTopic {
  id: string
  category: 'Speaking Part 1' | 'Speaking Part 2' | 'Writing Task 2'
  topicName: string
  prompt: string
  bulletPoints?: string[]
  simpleModel: string
  advancedModel: string
  vietnameseTranslation: string
  highlightedCollocations: { term: string; meaningVi: string }[]
  examinerTips: string
}

export const FORECAST_TOPICS: ForecastTopic[] = [
  {
    id: 'fc-sp2-crowded-place',
    category: 'Speaking Part 2',
    topicName: 'A Memorable Crowded Place',
    prompt: 'Describe a crowded place you visited that left an impression on you.',
    bulletPoints: [
      'Where the place is located',
      'When you went there and who you were with',
      'What activities people were doing',
      'And explain how you felt being in that crowded environment',
    ],
    simpleModel:
      'I would like to describe Ben Thanh Night Market in Ho Chi Minh City. I went there with my college friends during our summer vacation. The market was packed with domestic tourists and foreign travelers browsing street food stalls and souvenir shops. Although the vibrant atmosphere was energetic, the stifling humidity and loud bargaining made me feel somewhat overwhelmed after two hours.',
    advancedModel:
      'I would like to recount my visit to the bustling Ben Thanh Market in the heart of Ho Chi Minh City during the lunar festive season. Stepping into the labyrinthine alleys, I was instantly engulfed by a kaleidoscopic sensory overload: aromatic culinary aromas wafting from sizzling street stalls, incandescent lantern illuminations, and the melodic cadence of local vendors negotiating prices. Navigating through the shoulder-to-shoulder throng was initially claustrophobic, yet the infectious communal camaraderie transformed the experience into an exhilarating celebration of metropolitan vibrancy.',
    vietnameseTranslation:
      'Tôi muốn kể về chuyến thăm chợ Bến Thành nhộn nhịp ở trung tâm TP.HCM vào dịp Tết. Bước vào những con hẻm quanh co như mê cung, tôi lập tức bị cuốn vào một bữa tiệc giác quan đa sắc màu: mùi thức ăn thơm lừng từ các quầy hàng xèo xèo trên bếp, ánh đèn lồng rực rỡ và nhịp điệu mặc cả du dương của người bán hàng. Len lỏi qua đám đông chen chúc vai sát vai lúc đầu khá ngột ngạt, nhưng không khí thân tình dễ lây lan đã biến trải nghiệm này thành một buổi hội hào hứng, tôn vinh sự sống động của đô thị lớn.',
    highlightedCollocations: [
      { term: 'labyrinthine alleys', meaningVi: 'những con hẻm quanh co như mê cung' },
      { term: 'kaleidoscopic sensory overload', meaningVi: 'sự quá tải giác quan đa sắc màu' },
      { term: 'aromatic culinary aromas', meaningVi: 'hương vị ẩm thực thơm lừng' },
      { term: 'shoulder-to-shoulder throng', meaningVi: 'đám đông chen chúc vai sát vai' },
      { term: 'metropolitan vibrancy', meaningVi: 'sự sống động của đô thị lớn' },
    ],
    examinerTips:
      'Tránh dùng các tính từ cơ bản như "very crowded", "very noisy". Thay vào đó, hãy miêu tả đa giác quan (âm thanh, mùi vị, thị giác) như kaleidoscopic, labyrinthine, aromatic.',
  },
  {
    id: 'fc-sp1-video-games',
    category: 'Speaking Part 1',
    topicName: 'Video Games & Digital Entertainment',
    prompt: 'Do you often play video games in your leisure time?',
    simpleModel:
      'Yes, I enjoy playing video games on weekends. It helps me relax after exhausting classes and allows me to connect with friends remotely through cooperative multiplayer matches.',
    advancedModel:
      'To be entirely candid, I periodically indulge in story-driven video games as an avenue for cognitive decompression. Immersing myself in interactive virtual narratives enables me to temporarily disconnect from academic pressures, whilst fostering strategic problem-solving and rapid reflexes.',
    vietnameseTranslation:
      'Thành thật mà nói, tôi thi thoảng đắm chìm vào các tựa game có cốt truyện sâu sắc như một liều thuốc giải tỏa nhận thức. Việc hòa mình vào các thế giới tương tác giúp tôi tạm gác lại áp lực học tập, đồng thời rèn luyện tư duy chiến lược và phản xạ nhanh.',
    highlightedCollocations: [
      { term: 'cognitive decompression', meaningVi: 'sự giải tỏa áp lực nhận thức/tinh thần' },
      { term: 'interactive virtual narratives', meaningVi: 'cốt truyện tương tác thế giới ảo' },
      { term: 'strategic problem-solving', meaningVi: 'tư duy giải quyết vấn đề chiến lược' },
    ],
    examinerTips:
      'Mở đầu tự nhiên với các cụm conversational fillers: "To be entirely candid", "I periodically indulge in".',
  },
  {
    id: 'fc-wt2-remote-work',
    category: 'Writing Task 2',
    topicName: 'Remote Work vs Office Attendance',
    prompt:
      'In many countries, an increasing number of companies are allowing employees to work remotely from home rather than attending physical offices. Do the advantages of this trend outweigh the disadvantages?',
    simpleModel:
      'Remote work provides remarkable flexibility and reduces commuting expenses for staff. However, prolonged telecommuting can blur work-life boundaries and diminish corporate team unity. Overall, the benefits in productivity outweigh these drawbacks if appropriate communication protocols are maintained.',
    advancedModel:
      'The paradigm shift towards telecommuting has restructured contemporary corporate culture. While virtual employment risks eroding workplace cohesion and precipitating sedentary isolation, I am firmly convinced that its socioeconomic merits—specifically substantial temporal savings, reduced overhead expenditures, and geographic recruitment flexibility—substantially outweigh the associated shortcomings.',
    vietnameseTranslation:
      'Sự thay đổi mô hình sang làm việc từ xa đã tái cấu trúc văn hóa doanh nghiệp hiện đại. Mặc dù việc làm ảo có thể làm suy giảm sự gắn kết đồng đội và gây ra sự cô lập ít vận động, tôi hoàn toàn tin rằng các lợi ích về kinh tế xã hội - đặc biệt là tiết kiệm thời gian, cắt giảm chi phí vận hành và linh hoạt tuyển dụng - vượt trội hơn hẳn các bất cập.',
    highlightedCollocations: [
      { term: 'paradigm shift', meaningVi: 'sự thay đổi mô hình mang tính bước ngoặt' },
      { term: 'eroding workplace cohesion', meaningVi: 'làm suy giảm sự gắn kết nơi làm việc' },
      { term: 'sedentary isolation', meaningVi: 'sự cô lập ít vận động' },
      { term: 'overhead expenditures', meaningVi: 'chi phí quản lý vận hành' },
    ],
    examinerTips:
      'Với dạng bài "Do advantages outweigh disadvantages?", cần đưa ra kết luận dứt khoát (substantially outweigh) và đánh giá cả 2 mặt theo tỷ lệ 60/40 hoặc 70/30.',
  },
]
