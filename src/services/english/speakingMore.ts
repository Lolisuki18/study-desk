import type { SpeakingPart1Topic, SpeakingPart2CueCard } from './speakingLab'

/** Model answers written for this app; every highlighted phrase is in its answer (checked by bundledExercises.test.ts). */
export const MORE_PART1_TOPICS: SpeakingPart1Topic[] = [
  {
    id: 'sp1-hometown',
    topic: 'Hometown',
    examinerTip: 'Nói một chi tiết cụ thể của quê bạn thay vì chỉ khen đẹp hay yên bình.',
    questions: [
      {
        question: 'Where is your hometown?',
        modelAnswer: 'I come from a small town in the south of Vietnam, about two hours from the nearest big city. It is surrounded by rice fields, so it feels very green for most of the year.',
        translation: 'Tôi đến từ một thị trấn nhỏ ở miền Nam Việt Nam, cách thành phố lớn gần nhất khoảng hai tiếng. Nơi đó được bao quanh bởi những cánh đồng lúa nên gần như quanh năm xanh mát.',
        keyVocab: ['the nearest big city', 'surrounded by rice fields', 'for most of the year'],
      },
      {
        question: 'What do you like most about it?',
        modelAnswer: 'What I like most is the pace of life. People still stop to chat in the street, and nobody seems to be in a hurry. Whenever I go back, I sleep better and worry less.',
        translation: 'Điều tôi thích nhất là nhịp sống. Mọi người vẫn dừng lại trò chuyện ngoài đường và dường như không ai vội vã. Mỗi lần về, tôi ngủ ngon hơn và bớt lo nghĩ.',
        keyVocab: ['the pace of life', 'stop to chat', 'in a hurry'],
      },
      {
        question: 'Has your hometown changed much in recent years?',
        modelAnswer: 'Yes, quite a lot. The main road has been widened and several cafés have opened, which is convenient. On the other hand, some of the old houses have been knocked down, and I find that a little sad.',
        translation: 'Có, thay đổi khá nhiều. Con đường chính đã được mở rộng và vài quán cà phê đã mở, khá tiện lợi. Mặt khác, một số ngôi nhà cũ đã bị phá bỏ, và tôi thấy hơi buồn vì điều đó.',
        keyVocab: ['has been widened', 'on the other hand', 'knocked down'],
      },
    ],
  },
  {
    id: 'sp1-food',
    topic: 'Food & Cooking',
    examinerTip: 'Gọi tên món ăn rồi giải thích ngắn bằng tiếng Anh, vì giám khảo có thể không biết món đó.',
    questions: [
      {
        question: 'What kind of food do you enjoy?',
        modelAnswer: 'I am a big fan of noodle soup, especially pho, which is a beef or chicken broth with rice noodles and fresh herbs. It is light but filling, so I can eat it at any time of day.',
        translation: 'Tôi rất thích các món nước có sợi, đặc biệt là phở, tức nước dùng bò hoặc gà với bánh phở và rau thơm. Món này nhẹ bụng mà vẫn no nên tôi ăn lúc nào cũng được.',
        keyVocab: ['a big fan of', 'fresh herbs', 'light but filling'],
      },
      {
        question: 'Do you often cook at home?',
        modelAnswer: 'Not as often as I would like to. On weekdays I usually eat at the canteen because it saves time, but at weekends I try to cook a proper meal with my family.',
        translation: 'Không thường xuyên như tôi mong muốn. Ngày thường tôi hay ăn ở căng tin vì tiết kiệm thời gian, nhưng cuối tuần tôi cố gắng nấu một bữa đàng hoàng cùng gia đình.',
        keyVocab: ['not as often as I would like to', 'saves time', 'a proper meal'],
      },
      {
        question: 'Is there any food you did not like as a child but like now?',
        modelAnswer: 'Yes, bitter melon. I used to push it to the side of my plate, but my taste has changed over the years. Now I actually order it when I eat out.',
        translation: 'Có, đó là khổ qua. Hồi nhỏ tôi hay gạt nó sang mép đĩa, nhưng khẩu vị của tôi thay đổi theo năm tháng. Giờ thì đi ăn ngoài tôi còn chủ động gọi món đó.',
        keyVocab: ['used to push it', 'my taste has changed', 'eat out'],
      },
    ],
  },
  {
    id: 'sp1-music',
    topic: 'Music',
    examinerTip: 'Khi nói về thói quen, dùng trạng từ tần suất (usually, hardly ever) và nói rõ bạn làm việc đó khi nào.',
    questions: [
      {
        question: 'When do you usually listen to music?',
        modelAnswer: 'Mostly when I am on the move. I put on my headphones on the bus because it makes the journey feel shorter. I hardly ever listen to songs while studying, since the lyrics distract me.',
        translation: 'Chủ yếu là lúc di chuyển. Tôi đeo tai nghe khi đi xe buýt vì như vậy thấy quãng đường ngắn hơn. Tôi hầu như không nghe nhạc có lời khi học vì lời bài hát làm tôi mất tập trung.',
        keyVocab: ['on the move', 'hardly ever', 'the lyrics distract me'],
      },
      {
        question: 'Have you ever learned to play an instrument?',
        modelAnswer: 'I took guitar lessons for about a year when I was at school. I gave up because I did not practise enough, but I would love to pick it up again one day.',
        translation: 'Tôi từng học guitar khoảng một năm khi còn đi học. Tôi bỏ dở vì không tập đủ, nhưng rất muốn một ngày nào đó học lại.',
        keyVocab: ['took guitar lessons', 'gave up', 'pick it up again'],
      },
      {
        question: 'Do you prefer live music or recorded music?',
        modelAnswer: 'I would go for live music if I could afford it more often. The sound is not always perfect, but the atmosphere makes up for that. For everyday listening, recorded music is simply more practical.',
        translation: 'Nếu có điều kiện đi thường xuyên hơn thì tôi chọn nhạc sống. Âm thanh không phải lúc nào cũng hoàn hảo, nhưng không khí bù lại cho điều đó. Còn nghe hằng ngày thì nhạc thu âm tiện hơn.',
        keyVocab: ['go for live music', 'the atmosphere makes up for that', 'more practical'],
      },
    ],
  },
  {
    id: 'sp1-weather',
    topic: 'Weather & Seasons',
    examinerTip: 'Nếu nơi bạn sống chỉ có mùa mưa và mùa khô, cứ nói đúng như vậy. Không cần cố nói về bốn mùa.',
    questions: [
      {
        question: 'What is the weather like where you live?',
        modelAnswer: 'It is hot and humid all year round. We have a dry season and a rainy season, and during the rainy season there is often a heavy shower in the afternoon.',
        translation: 'Trời nóng ẩm quanh năm. Chỗ tôi có mùa khô và mùa mưa, vào mùa mưa thường có mưa lớn vào buổi chiều.',
        keyVocab: ['hot and humid', 'all year round', 'a heavy shower'],
      },
      {
        question: 'Does the weather affect your mood?',
        modelAnswer: 'Definitely. On grey days I tend to feel sleepy and get less done. A bright morning has the opposite effect, and I am much more likely to go for a run.',
        translation: 'Chắc chắn rồi. Những ngày u ám tôi hay buồn ngủ và làm được ít việc hơn. Buổi sáng nắng đẹp thì ngược lại, tôi có hứng chạy bộ hơn nhiều.',
        keyVocab: ['tend to feel sleepy', 'has the opposite effect', 'much more likely to'],
      },
      {
        question: 'Would you like to live in a colder country?',
        modelAnswer: 'For a short period, yes. I have never seen snow, so I am curious about it. In the long run, however, I think I would miss the sunshine.',
        translation: 'Trong một thời gian ngắn thì có. Tôi chưa từng thấy tuyết nên rất tò mò. Nhưng về lâu dài, tôi nghĩ mình sẽ nhớ ánh nắng.',
        keyVocab: ['for a short period', 'curious about', 'in the long run'],
      },
    ],
  },
  {
    id: 'sp1-freetime',
    topic: 'Free Time',
    examinerTip: 'Sau khi nêu hoạt động, thêm một câu nói vì sao bạn thích hoặc lần gần nhất bạn làm việc đó.',
    questions: [
      {
        question: 'What do you do to relax after a busy day?',
        modelAnswer: 'I usually go for a short walk around my neighbourhood. It helps me clear my head, especially after sitting at a desk for hours. After that I might watch an episode of a series.',
        translation: 'Tôi thường đi bộ một vòng ngắn quanh khu nhà. Việc đó giúp đầu óc tôi thoải mái, nhất là sau nhiều giờ ngồi bàn. Sau đó có thể tôi xem một tập phim.',
        keyVocab: ['go for a short walk', 'clear my head', 'an episode of a series'],
      },
      {
        question: 'Do you prefer to spend your free time alone or with friends?',
        modelAnswer: 'It depends on my energy. After a stressful week I need some time to myself, but on a normal weekend I would rather meet up with friends and have a good laugh.',
        translation: 'Tùy vào sức của tôi. Sau một tuần căng thẳng tôi cần thời gian cho riêng mình, còn cuối tuần bình thường tôi thích gặp bạn bè và cười đùa thoải mái hơn.',
        keyVocab: ['time to myself', 'would rather meet up with', 'have a good laugh'],
      },
      {
        question: 'Is there a new hobby you would like to try?',
        modelAnswer: 'I have been meaning to try photography for ages. I do not need an expensive camera to begin with, so my phone will do. The hard part is getting into the habit.',
        translation: 'Tôi định thử chụp ảnh từ lâu rồi. Lúc đầu không cần máy ảnh đắt tiền, dùng điện thoại là được. Cái khó là tạo thành thói quen.',
        keyVocab: ['have been meaning to', 'to begin with', 'getting into the habit'],
      },
    ],
  },
  {
    id: 'sp1-travel',
    topic: 'Daily Travel',
    examinerTip: 'Dùng số liệu ước lượng tự nhiên như "about twenty minutes" thay vì chỉ nói "not long".',
    questions: [
      {
        question: 'How do you usually get to school or work?',
        modelAnswer: 'I go by motorbike, like most people in my city. It takes about twenty minutes, or nearly twice as long if I get stuck in traffic.',
        translation: 'Tôi đi xe máy như phần lớn người dân thành phố tôi. Mất khoảng hai mươi phút, hoặc gần gấp đôi nếu bị kẹt xe.',
        keyVocab: ['go by motorbike', 'nearly twice as long', 'get stuck in traffic'],
      },
      {
        question: 'What do you think of public transport in your area?',
        modelAnswer: 'It is cheap, but it is not very reliable. The buses do not always run on time, so I only take one when I am not in a rush. It would help if there were more of them.',
        translation: 'Rẻ nhưng không đáng tin cậy lắm. Xe buýt không phải lúc nào cũng chạy đúng giờ nên tôi chỉ đi khi không vội. Nếu có nhiều chuyến hơn thì sẽ tốt hơn.',
        keyVocab: ['not very reliable', 'run on time', 'in a rush'],
      },
      {
        question: 'Would you like to walk or cycle more?',
        modelAnswer: 'I would, mainly for the exercise. The problem is that there are very few cycle lanes, so I do not feel safe among the cars. I do walk whenever the distance is short enough.',
        translation: 'Có, chủ yếu là để vận động. Vấn đề là có rất ít làn đường cho xe đạp nên tôi không thấy an toàn khi đi giữa ô tô. Quãng đường đủ ngắn thì tôi vẫn đi bộ.',
        keyVocab: ['for the exercise', 'cycle lanes', 'short enough'],
      },
    ],
  },
]

const timing = { preparationTimeSeconds: 60, speakingTimeSeconds: 120 }

export const MORE_CUE_CARDS: SpeakingPart2CueCard[] = [
  {
    id: 'sp2-person',
    title: 'A Person Who Helped You',
    cuePrompt: 'Describe a person who has helped you a lot.',
    bulletPoints: ['Who this person is', 'How you know them', 'What they did to help you', 'And explain how you feel about their help'],
    ...timing,
    frameworkGuide: [
      { part: 'Who (20s)', prompt: 'Name the person and say how you met.' },
      { part: 'The situation (35s)', prompt: 'Explain what was going wrong before they helped.' },
      { part: 'The help (40s)', prompt: 'Describe what they did, step by step.' },
      { part: 'Your feelings (25s)', prompt: 'Say what changed and what you learned.' },
    ],
    modelAnswer: 'I would like to talk about my high school maths teacher, Mr Long. He taught me for two years, and at the beginning I was one of the weakest students in the class. I was too embarrassed to ask questions, so I kept falling behind. One day he asked me to stay after class. I expected him to be angry, but instead he offered to go over the difficult parts with me every Wednesday. He never made me feel stupid. He broke each problem down into small steps and waited patiently until I found the answer on my own. Within a few months my marks had improved, and, more importantly, I was no longer afraid of making mistakes. Looking back, I am deeply grateful to him, because he gave up his free time and asked for nothing in return. He is the reason I now try to help classmates who are struggling.',
    translation: 'Tôi muốn nói về thầy Long, giáo viên toán cấp ba của tôi. Thầy dạy tôi hai năm, và lúc đầu tôi là một trong những học sinh yếu nhất lớp. Tôi quá ngại để đặt câu hỏi nên ngày càng tụt lại. Một hôm thầy bảo tôi ở lại sau giờ học. Tôi tưởng thầy sẽ giận, nhưng thầy lại đề nghị thứ Tư hằng tuần ôn lại phần khó cùng tôi. Thầy chưa bao giờ làm tôi thấy mình ngốc. Thầy chia mỗi bài thành từng bước nhỏ và kiên nhẫn chờ tôi tự tìm ra đáp án. Sau vài tháng điểm của tôi khá lên, và quan trọng hơn là tôi không còn sợ mắc lỗi. Nhìn lại, tôi vô cùng biết ơn thầy vì thầy đã bỏ thời gian rảnh mà không đòi hỏi gì. Nhờ thầy mà giờ tôi cố gắng giúp những bạn cùng lớp đang gặp khó khăn.',
    lexicalHighlights: ['kept falling behind', 'go over the difficult parts', 'broke each problem down', 'on my own', 'deeply grateful', 'asked for nothing in return'],
  },
  {
    id: 'sp2-place',
    title: 'A Quiet Place You Like',
    cuePrompt: 'Describe a quiet place where you like to spend time.',
    bulletPoints: ['Where it is', 'How you found it', 'What you do there', 'And explain why you like this place'],
    ...timing,
    frameworkGuide: [
      { part: 'Location (20s)', prompt: 'Say where it is and what it looks like.' },
      { part: 'Discovery (25s)', prompt: 'Tell how you came across it.' },
      { part: 'Activities (35s)', prompt: 'Describe a typical visit using the senses.' },
      { part: 'Why (40s)', prompt: 'Compare it with the rest of your day.' },
    ],
    modelAnswer: 'The place I want to describe is a small public library about ten minutes from my house. It is an old two-storey building with a garden at the back, and most people walk past without noticing it. I came across it by accident. It started pouring with rain while I was cycling home, so I ran inside to wait until it stopped. I ended up staying for three hours. These days I go there almost every Sunday morning. I always choose the same seat by the window on the upper floor, where I can hear nothing except the birds and the sound of pages being turned. Sometimes I study, but quite often I just read a novel or look out at the trees. I love it because it is a complete contrast to the rest of my week. My street is noisy and my phone never stops ringing, whereas in the library I can finally slow down and concentrate on one thing at a time.',
    translation: 'Nơi tôi muốn mô tả là một thư viện công cộng nhỏ cách nhà tôi khoảng mười phút. Đó là tòa nhà cũ hai tầng có khu vườn phía sau, và phần lớn mọi người đi ngang mà không để ý. Tôi tình cờ tìm ra nó. Trời đổ mưa lớn khi tôi đang đạp xe về nhà nên tôi chạy vào trú. Rốt cuộc tôi ở lại ba tiếng. Dạo này gần như sáng Chủ nhật nào tôi cũng đến. Tôi luôn chọn đúng một chỗ bên cửa sổ tầng trên, nơi chỉ nghe thấy tiếng chim và tiếng lật sách. Có lúc tôi học, nhưng khá thường xuyên tôi chỉ đọc tiểu thuyết hoặc ngắm cây. Tôi thích nơi này vì nó hoàn toàn trái ngược với phần còn lại trong tuần. Đường nhà tôi ồn ào và điện thoại reo liên tục, còn ở thư viện tôi được sống chậm lại và tập trung vào từng việc một.',
    lexicalHighlights: ['came across it by accident', 'pouring with rain', 'ended up staying', 'a complete contrast to', 'slow down', 'one thing at a time'],
  },
  {
    id: 'sp2-object',
    title: 'Something You Own That Is Important',
    cuePrompt: 'Describe an object you own that is important to you.',
    bulletPoints: ['What it is', 'How you got it', 'How you use it', 'And explain why it is important to you'],
    ...timing,
    frameworkGuide: [
      { part: 'The object (20s)', prompt: 'Describe its size, colour, age and condition.' },
      { part: 'Its story (35s)', prompt: 'Say who gave it to you and when.' },
      { part: 'Use (30s)', prompt: 'Explain when you use it nowadays.' },
      { part: 'Meaning (35s)', prompt: 'Show why money could not replace it.' },
    ],
    modelAnswer: 'I am going to tell you about my grandfather\'s wristwatch. It is a simple watch with a white face and a brown leather strap, and there is a small scratch on the glass. My grandfather wore it every day when he worked as a train driver, because being late was simply not an option in his job. He passed it down to me on the day I started university. I remember that he took it off his own wrist, which made the moment even more special. I do not wear it every day, as I am worried about damaging it. I save it for important occasions such as exams and interviews. It may sound silly, but it calms my nerves. In terms of money it is probably not worth much. For me, though, it has great sentimental value. Whenever I look at it, I am reminded of how hard he worked, and I feel that I should make good use of my own time.',
    translation: 'Tôi sẽ kể về chiếc đồng hồ đeo tay của ông tôi. Đó là chiếc đồng hồ đơn giản, mặt trắng, dây da nâu, có một vết xước nhỏ trên mặt kính. Ông đeo nó mỗi ngày khi còn lái tàu hỏa, vì với công việc của ông thì không được phép trễ. Ông trao lại cho tôi vào ngày tôi vào đại học. Tôi nhớ ông tháo nó ra từ chính cổ tay mình, khiến khoảnh khắc ấy càng đặc biệt. Tôi không đeo hằng ngày vì sợ làm hỏng. Tôi để dành cho những dịp quan trọng như thi cử và phỏng vấn. Nghe có vẻ ngốc nhưng nó giúp tôi bớt hồi hộp. Về tiền bạc chắc nó không đáng bao nhiêu. Nhưng với tôi, nó có giá trị tinh thần rất lớn. Mỗi lần nhìn nó, tôi lại nhớ ông đã làm việc vất vả thế nào và thấy mình nên dùng thời gian cho tốt.',
    lexicalHighlights: ['not an option', 'passed it down to me', 'important occasions', 'calms my nerves', 'sentimental value', 'make good use of'],
  },
  {
    id: 'sp2-skill',
    title: 'A Skill You Want to Learn',
    cuePrompt: 'Describe a skill you would like to learn in the future.',
    bulletPoints: ['What the skill is', 'Why you want to learn it', 'How you would learn it', 'And explain how it would change your life'],
    ...timing,
    frameworkGuide: [
      { part: 'The skill (15s)', prompt: 'Name it and say whether you have tried before.' },
      { part: 'Reason (35s)', prompt: 'Give one personal story as the reason.' },
      { part: 'Plan (35s)', prompt: 'Say what you would do first, next and later.' },
      { part: 'Result (35s)', prompt: 'Imagine your life afterwards with "would".' },
    ],
    modelAnswer: 'A skill I have wanted to learn for a long time is swimming. This may surprise you, because I grew up near a river, but my parents were always worried about safety and never let me go in. The main reason I want to learn is an experience I had last summer. My friends and I went to the beach, and while everybody else was having fun in the water, I had to sit on the sand and look after the bags. I felt left out, and I promised myself that it would not happen again. My plan is to sign up for a beginners\' course at the local pool. I would rather learn from a coach than from videos, since a coach can correct my mistakes straight away. If I practised twice a week, I think I could gain confidence within a few months. Being able to swim would open up new activities for me, like snorkelling, and it would also be a useful way to stay fit. Above all, it could save my life one day.',
    translation: 'Kỹ năng tôi muốn học từ lâu là bơi. Có thể bạn ngạc nhiên vì tôi lớn lên gần sông, nhưng bố mẹ luôn lo về an toàn nên không bao giờ cho tôi xuống nước. Lý do chính là một chuyện hồi hè năm ngoái. Tôi cùng bạn bè ra biển, trong khi mọi người vui đùa dưới nước thì tôi phải ngồi trên cát trông đồ. Tôi thấy mình lạc lõng và tự hứa chuyện đó sẽ không lặp lại. Kế hoạch của tôi là đăng ký khóa cho người mới ở hồ bơi gần nhà. Tôi thích học với huấn luyện viên hơn là xem video, vì huấn luyện viên sửa lỗi được ngay. Nếu tập hai buổi mỗi tuần, tôi nghĩ mình có thể tự tin hơn sau vài tháng. Biết bơi sẽ mở ra những hoạt động mới như lặn ngắm san hô, và cũng là cách hữu ích để giữ dáng. Trên hết, một ngày nào đó nó có thể cứu mạng tôi.',
    lexicalHighlights: ['felt left out', 'promised myself', 'sign up for', 'straight away', 'gain confidence', 'stay fit'],
  },
  {
    id: 'sp2-trip',
    title: 'A Trip That Did Not Go as Planned',
    cuePrompt: 'Describe a trip that did not go as planned.',
    bulletPoints: ['Where you were going', 'Who you were with', 'What went wrong', 'And explain how you felt about it afterwards'],
    ...timing,
    frameworkGuide: [
      { part: 'The plan (25s)', prompt: 'Say what was supposed to happen.' },
      { part: 'The problem (35s)', prompt: 'Use past tenses to tell the story in order.' },
      { part: 'The solution (30s)', prompt: 'Explain what you did instead.' },
      { part: 'Afterwards (30s)', prompt: 'Say how you see it now.' },
    ],
    modelAnswer: 'This happened about two years ago, when three friends and I decided to spend a weekend in the mountains. We had planned everything carefully: the bus, a guesthouse and even a list of cafés to visit. Everything went wrong from the start. First, one of us overslept, so we missed the early bus and had to wait four hours for the next one. Then, when we finally arrived, it turned out that the guesthouse had lost our booking. It was dark and freezing, and every other place seemed to be full. Luckily, the owner of a small noodle shop took pity on us. She let us stay in her spare room and even cooked us dinner. The next day it was too foggy to see the view, so we spent the morning helping her in the kitchen and listening to her stories. At the time I was annoyed, but now it is the trip we talk about most. It taught me that the best memories are often the ones you cannot plan.',
    translation: 'Chuyện xảy ra khoảng hai năm trước, khi tôi và ba người bạn quyết định đi núi cuối tuần. Chúng tôi lên kế hoạch kỹ lưỡng: xe buýt, nhà nghỉ và cả danh sách quán cà phê. Mọi thứ hỏng ngay từ đầu. Trước tiên, một người ngủ quên nên chúng tôi lỡ chuyến sớm và phải đợi bốn tiếng. Rồi khi tới nơi thì hóa ra nhà nghỉ làm mất thông tin đặt phòng. Trời tối, lạnh cóng, và chỗ nào cũng có vẻ hết phòng. May thay, cô chủ một quán mì nhỏ thương tình. Cô cho chúng tôi ở phòng trống và còn nấu bữa tối. Hôm sau sương mù dày không ngắm cảnh được, nên cả buổi sáng chúng tôi phụ cô làm bếp và nghe cô kể chuyện. Lúc đó tôi bực, nhưng giờ đó lại là chuyến đi chúng tôi nhắc đến nhiều nhất. Nó dạy tôi rằng kỷ niệm đẹp nhất thường là thứ không lên kế hoạch được.',
    lexicalHighlights: ['went wrong from the start', 'missed the early bus', 'it turned out that', 'took pity on us', 'too foggy to see', 'at the time'],
  },
  {
    id: 'sp2-book',
    title: 'A Book or Film You Enjoyed',
    cuePrompt: 'Describe a book or film that you enjoyed.',
    bulletPoints: ['What it was', 'When you read or watched it', 'What it was about', 'And explain why you enjoyed it'],
    ...timing,
    frameworkGuide: [
      { part: 'Introduction (15s)', prompt: 'Give the title and the type of story.' },
      { part: 'When (20s)', prompt: 'Say how you came to read or watch it.' },
      { part: 'The story (40s)', prompt: 'Summarise it in the present tense, without the ending.' },
      { part: 'Your opinion (45s)', prompt: 'Give two reasons, with an example for each.' },
    ],
    modelAnswer: 'I would like to talk about The Little Prince, a short novel by Antoine de Saint-Exupéry. My cousin gave me a copy when I was about twelve, but I did not really appreciate it until I read it again last year. The story is told by a pilot whose plane has crashed in the desert. There he meets a boy who comes from a tiny planet, and the boy tells him about his journey and the strange adults he has met along the way. One of them, for example, spends all his time counting stars that he believes he owns. On the surface it is a children\'s book, yet it makes you think about what really matters in life. That is the first reason I enjoyed it. The second is the language. The sentences are simple and easy to follow, but many of them have a deeper meaning. When I was a child I liked the pictures. As an adult, I recognised myself in some of those busy grown-ups, and that made me laugh and feel slightly guilty at the same time.',
    translation: 'Tôi muốn nói về Hoàng tử bé, một tiểu thuyết ngắn của Antoine de Saint-Exupéry. Anh họ tặng tôi một cuốn khi tôi khoảng mười hai tuổi, nhưng mãi đến năm ngoái đọc lại tôi mới thật sự cảm được. Câu chuyện do một phi công kể lại, máy bay của anh rơi xuống sa mạc. Ở đó anh gặp một cậu bé đến từ một hành tinh tí hon, và cậu kể về hành trình của mình cùng những người lớn kỳ lạ đã gặp. Chẳng hạn, có người dành cả thời gian để đếm những ngôi sao mà ông ta tin là của mình. Nhìn bề ngoài thì đó là sách thiếu nhi, nhưng nó khiến ta nghĩ về điều gì thật sự quan trọng trong đời. Đó là lý do đầu tiên tôi thích nó. Lý do thứ hai là ngôn từ. Câu văn đơn giản, dễ theo dõi, nhưng nhiều câu có ý nghĩa sâu hơn. Hồi nhỏ tôi thích tranh vẽ. Khi lớn, tôi nhận ra mình trong vài người lớn bận rộn ấy, điều đó khiến tôi vừa buồn cười vừa thấy hơi có lỗi.',
    lexicalHighlights: ['along the way', 'on the surface', 'what really matters', 'easy to follow', 'a deeper meaning', 'at the same time'],
  },
]

/** Part 3: the discussion that follows a cue card. The id is "sp3-" plus the end of the card's id. */
export const SPEAKING_PART3_TOPICS: SpeakingPart1Topic[] = [
  {
    id: 'sp3-speech',
    topic: 'Public Speaking',
    examinerTip: 'Part 3 hỏi về xã hội nói chung. Trả lời theo khuôn: ý kiến, lý do, ví dụ.',
    questions: [
      {
        question: 'Why are some people afraid of speaking in public?',
        modelAnswer: 'I think it comes down to the fear of being judged. When you stand in front of a crowd, every small mistake feels enormous, even though the audience usually forgets it within seconds. A lack of practice makes it worse, since many schools only assess written work.',
        translation: 'Tôi nghĩ rốt cuộc là do sợ bị đánh giá. Khi đứng trước đám đông, lỗi nhỏ nào cũng thấy rất to, dù khán giả thường quên ngay sau vài giây. Thiếu luyện tập càng làm nặng thêm, vì nhiều trường chỉ chấm bài viết.',
        keyVocab: ['comes down to', 'the fear of being judged', 'a lack of practice'],
      },
      {
        question: 'Should children be taught public speaking at school?',
        modelAnswer: 'Yes, I believe they should, provided that it is done gently. Young children are often less self-conscious than teenagers, so it is a good time to start. Short activities, such as presenting a favourite toy, would build confidence without putting them under pressure.',
        translation: 'Có, tôi tin là nên, miễn là thực hiện nhẹ nhàng. Trẻ nhỏ thường ít ngại ngùng hơn thiếu niên nên đó là lúc thích hợp để bắt đầu. Những hoạt động ngắn như giới thiệu món đồ chơi yêu thích sẽ xây dựng sự tự tin mà không gây áp lực.',
        keyVocab: ['provided that', 'less self-conscious', 'build confidence'],
      },
      {
        question: 'Will face-to-face speeches become less important because of online video?',
        modelAnswer: 'To some extent, perhaps. Online talks reach far more people at a much lower cost. Having said that, a live audience gives the speaker immediate feedback, and I doubt that a screen can fully replace that connection.',
        translation: 'Ở một mức độ nào đó thì có thể. Bài nói trực tuyến tới được nhiều người hơn hẳn với chi phí thấp hơn nhiều. Tuy vậy, khán giả trực tiếp cho người nói phản hồi ngay, và tôi không nghĩ màn hình thay thế hoàn toàn được sự kết nối đó.',
        keyVocab: ['to some extent', 'having said that', 'immediate feedback'],
      },
    ],
  },
  {
    id: 'sp3-problem',
    topic: 'Solving Problems',
    examinerTip: 'Khi so sánh hai nhóm người, dùng "whereas" hoặc "while" để đặt hai ý cạnh nhau.',
    questions: [
      {
        question: 'Do young people and older people solve problems differently?',
        modelAnswer: 'In general, I would say so. Younger people tend to search online and try things quickly, whereas older people rely on experience and take their time. Neither approach is better in every case, which is why mixed teams often work well.',
        translation: 'Nói chung thì có. Người trẻ thường tìm trên mạng và thử ngay, trong khi người lớn tuổi dựa vào kinh nghiệm và từ tốn hơn. Không cách nào tốt hơn trong mọi trường hợp, vì vậy nhóm nhiều lứa tuổi thường làm việc hiệu quả.',
        keyVocab: ['tend to search online', 'rely on experience', 'neither approach'],
      },
      {
        question: 'Is it better to solve a problem alone or in a group?',
        modelAnswer: 'It depends on the nature of the problem. If it needs deep concentration, working alone is more efficient. For complicated issues that affect many people, a group is preferable, because different points of view help you avoid obvious mistakes.',
        translation: 'Tùy vào bản chất vấn đề. Nếu cần tập trung sâu thì làm một mình hiệu quả hơn. Với vấn đề phức tạp ảnh hưởng nhiều người thì làm nhóm tốt hơn, vì các góc nhìn khác nhau giúp tránh những lỗi hiển nhiên.',
        keyVocab: ['the nature of the problem', 'more efficient', 'different points of view'],
      },
      {
        question: 'Should parents solve problems for their children?',
        modelAnswer: 'Only when safety is at risk. If parents step in every time, children never learn to cope with disappointment. A better way is to ask questions that guide them towards an answer and let them deal with the consequences of small mistakes.',
        translation: 'Chỉ khi liên quan đến an toàn. Nếu lần nào bố mẹ cũng can thiệp thì trẻ không học được cách đối mặt với thất vọng. Cách tốt hơn là đặt câu hỏi dẫn dắt trẻ tới câu trả lời và để trẻ chịu hậu quả của những lỗi nhỏ.',
        keyVocab: ['step in every time', 'cope with disappointment', 'deal with the consequences'],
      },
    ],
  },
  {
    id: 'sp3-person',
    topic: 'Helping Others',
    examinerTip: 'Nếu cần thời gian nghĩ, nói "That is an interesting question" rồi trả lời, đừng im lặng.',
    questions: [
      {
        question: 'Are people less willing to help strangers than in the past?',
        modelAnswer: 'It may seem that way in big cities, where everybody is in a hurry. However, I would not say that people have become selfish. After a flood, for instance, thousands of strangers donate food and money, so the willingness is still there.',
        translation: 'Ở thành phố lớn, nơi ai cũng vội, có thể trông như vậy. Nhưng tôi không cho rằng con người trở nên ích kỷ. Chẳng hạn sau một trận lũ, hàng nghìn người xa lạ quyên góp thức ăn và tiền, nên lòng sẵn sàng giúp đỡ vẫn còn.',
        keyVocab: ['it may seem that way', 'for instance', 'the willingness is still there'],
      },
      {
        question: 'Should community service be compulsory for students?',
        modelAnswer: 'I have mixed feelings about this. On the one hand, it would expose students to people they would never normally meet. On the other hand, forced kindness is not really kindness. Perhaps schools could reward volunteering rather than require it.',
        translation: 'Tôi thấy phân vân. Một mặt, việc đó giúp học sinh tiếp xúc với những người bình thường không bao giờ gặp. Mặt khác, lòng tốt bị ép buộc thì không hẳn là lòng tốt. Có lẽ trường nên khuyến khích tình nguyện thay vì bắt buộc.',
        keyVocab: ['mixed feelings', 'expose students to', 'reward volunteering'],
      },
      {
        question: 'What are the benefits of helping other people?',
        modelAnswer: 'The person who receives help is not the only one who gains. Volunteers often pick up practical skills, such as organising events, and widen their circle of friends. Many of them also say that it gives them a sense of purpose.',
        translation: 'Người được giúp không phải là người duy nhất có lợi. Tình nguyện viên thường học được kỹ năng thực tế như tổ chức sự kiện và mở rộng vòng bạn bè. Nhiều người còn nói việc đó cho họ cảm giác sống có mục đích.',
        keyVocab: ['pick up practical skills', 'widen their circle of friends', 'a sense of purpose'],
      },
    ],
  },
  {
    id: 'sp3-place',
    topic: 'Noise & City Life',
    examinerTip: 'Câu hỏi về nguyên nhân hoặc giải pháp: nêu hai ý, mỗi ý kèm một chi tiết.',
    questions: [
      {
        question: 'Why is it hard to find quiet places in cities?',
        modelAnswer: 'The main reason is that space is limited. Homes, shops and roads are squeezed together, so noise travels easily from one to another. On top of that, land is so valuable that parks are often the first thing to disappear.',
        translation: 'Lý do chính là không gian có hạn. Nhà ở, cửa hàng và đường sá chen chúc nên tiếng ồn dễ lan từ chỗ này sang chỗ khác. Thêm vào đó, đất quá giá trị nên công viên thường là thứ biến mất đầu tiên.',
        keyVocab: ['space is limited', 'squeezed together', 'on top of that'],
      },
      {
        question: 'What could governments do to reduce noise?',
        modelAnswer: 'They could start by limiting traffic in residential areas, especially at night. Investing in electric buses would also make a difference, since they are much quieter than diesel ones. Of course, rules are only useful if somebody enforces them.',
        translation: 'Họ có thể bắt đầu bằng việc hạn chế xe cộ trong khu dân cư, nhất là ban đêm. Đầu tư xe buýt điện cũng tạo khác biệt vì chúng êm hơn nhiều so với xe chạy dầu. Tất nhiên, quy định chỉ có ích khi có người thực thi.',
        keyVocab: ['residential areas', 'make a difference', 'enforces them'],
      },
      {
        question: 'Do you think people will move out of cities in the future?',
        modelAnswer: 'Some of them probably will, now that more jobs can be done from home. Even so, cities offer hospitals, universities and entertainment that small towns cannot match. My guess is that people will live on the edge of cities rather than leave them altogether.',
        translation: 'Một số người có lẽ sẽ chuyển, vì giờ nhiều việc làm được tại nhà. Dù vậy, thành phố có bệnh viện, đại học và giải trí mà thị trấn nhỏ không sánh được. Tôi đoán mọi người sẽ sống ở rìa thành phố hơn là rời hẳn.',
        keyVocab: ['now that', 'cannot match', 'rather than leave them altogether'],
      },
    ],
  },
  {
    id: 'sp3-object',
    topic: 'Possessions & Shopping',
    examinerTip: 'Khi nói về xu hướng, dùng hiện tại tiếp diễn hoặc hiện tại hoàn thành: "is becoming", "has grown".',
    questions: [
      {
        question: 'Why do people keep things they no longer need?',
        modelAnswer: 'Often it is because of the memories attached to them. A concert ticket is worthless as an object, yet it brings back a whole evening. Others simply think that the item might come in handy one day, although it rarely does.',
        translation: 'Thường là vì những kỷ niệm gắn với chúng. Một tấm vé hòa nhạc là vật vô giá trị, nhưng nó gợi lại cả một buổi tối. Người khác chỉ nghĩ món đồ có thể có lúc dùng tới, dù hiếm khi như vậy.',
        keyVocab: ['memories attached to them', 'brings back', 'come in handy'],
      },
      {
        question: 'Do people buy too many things nowadays?',
        modelAnswer: 'I am afraid so. Online shopping has made it possible to buy something in seconds, without thinking twice. Advertising plays a part as well, because it persuades us that we need the latest model when the old one works perfectly well.',
        translation: 'Tôi e là đúng vậy. Mua sắm trực tuyến giúp ta mua đồ trong vài giây mà không cần nghĩ lại. Quảng cáo cũng góp phần, vì nó thuyết phục ta cần mẫu mới nhất trong khi cái cũ vẫn chạy tốt.',
        keyVocab: ['without thinking twice', 'plays a part', 'the latest model'],
      },
      {
        question: 'Is it a good idea to buy second-hand goods?',
        modelAnswer: 'For most items, definitely. It is kinder to your wallet, and it keeps useful things out of the rubbish. I would be more careful with electrical goods, though, because it is hard to tell whether they are safe.',
        translation: 'Với phần lớn món đồ thì chắc chắn nên. Vừa đỡ tốn tiền, vừa giúp những thứ còn dùng được không thành rác. Nhưng tôi sẽ cẩn thận hơn với đồ điện, vì khó biết chúng có an toàn không.',
        keyVocab: ['kinder to your wallet', 'electrical goods', 'hard to tell whether'],
      },
    ],
  },
  {
    id: 'sp3-skill',
    topic: 'Learning New Skills',
    examinerTip: 'Đưa ví dụ về người khác hoặc xã hội, đừng chỉ kể chuyện của bản thân như ở Part 1.',
    questions: [
      {
        question: 'Which skills will be most useful in the future?',
        modelAnswer: 'Technical skills will matter, but they go out of date quickly. For that reason, I would put the ability to learn at the top of the list. Communication is equally vital, because machines still struggle to understand what people really want.',
        translation: 'Kỹ năng kỹ thuật sẽ quan trọng nhưng nhanh lỗi thời. Vì vậy tôi đặt khả năng học hỏi lên đầu danh sách. Giao tiếp cũng thiết yếu không kém, vì máy móc vẫn khó hiểu được con người thật sự muốn gì.',
        keyVocab: ['go out of date', 'the ability to learn', 'equally vital'],
      },
      {
        question: 'Is it harder for adults to learn new things?',
        modelAnswer: 'It can be, mostly because adults have less free time and are more afraid of looking foolish. On the positive side, they usually know exactly why they are learning, and that motivation can make up for a slower start.',
        translation: 'Có thể, chủ yếu vì người lớn ít thời gian rảnh và sợ trông ngớ ngẩn hơn. Mặt tích cực là họ thường biết rõ vì sao mình học, và động lực đó có thể bù cho khởi đầu chậm hơn.',
        keyVocab: ['afraid of looking foolish', 'on the positive side', 'make up for'],
      },
      {
        question: 'Can the internet replace teachers?',
        modelAnswer: 'Not completely, in my view. The internet is an excellent source of information, but it does not notice when a student is confused or losing interest. The ideal situation is a combination: videos for the basics and a teacher for personal guidance.',
        translation: 'Theo tôi là không hoàn toàn. Internet là nguồn thông tin tuyệt vời, nhưng nó không nhận ra khi học sinh bối rối hay mất hứng. Lý tưởng nhất là kết hợp: video cho phần cơ bản và giáo viên để hướng dẫn riêng.',
        keyVocab: ['an excellent source of information', 'losing interest', 'personal guidance'],
      },
    ],
  },
  {
    id: 'sp3-trip',
    topic: 'Tourism',
    examinerTip: 'Thể hiện hai mặt của vấn đề rồi chốt ý kiến của bạn ở câu cuối.',
    questions: [
      {
        question: 'Why do people enjoy travelling to other countries?',
        modelAnswer: 'I suppose the biggest attraction is the break from routine. Everything from the food to the traffic signs is different, so even an ordinary walk feels like an adventure. For some travellers, it is also a chance to practise a language.',
        translation: 'Tôi cho rằng điều hấp dẫn nhất là thoát khỏi nếp sống thường ngày. Từ món ăn đến biển báo giao thông đều khác nên đi dạo bình thường cũng như một cuộc phiêu lưu. Với một số người, đó còn là cơ hội luyện ngoại ngữ.',
        keyVocab: ['the break from routine', 'feels like an adventure', 'a chance to practise'],
      },
      {
        question: 'What problems can tourism cause for local people?',
        modelAnswer: 'When too many visitors arrive at once, prices go up and local people may no longer be able to afford to live there. Litter and noise are common complaints too. That said, tourism creates jobs, so the aim should be to manage it rather than stop it.',
        translation: 'Khi quá nhiều khách đến cùng lúc, giá cả tăng và người dân có thể không còn đủ tiền sống ở đó. Rác và tiếng ồn cũng hay bị phàn nàn. Tuy vậy, du lịch tạo việc làm, nên mục tiêu là quản lý chứ không phải ngăn lại.',
        keyVocab: ['afford to live there', 'common complaints', 'manage it rather than stop it'],
      },
      {
        question: 'Is it better to plan a trip in detail or to be spontaneous?',
        modelAnswer: 'I would recommend something in between. Booking the transport and the first night avoids a lot of stress. After that, it is wise to leave some gaps, because advice from local people is often better than any guidebook.',
        translation: 'Tôi khuyên nên ở khoảng giữa. Đặt trước phương tiện và đêm đầu tiên giúp tránh nhiều căng thẳng. Sau đó nên chừa khoảng trống, vì lời khuyên của người địa phương thường hay hơn mọi cuốn cẩm nang.',
        keyVocab: ['something in between', 'leave some gaps', 'any guidebook'],
      },
    ],
  },
  {
    id: 'sp3-book',
    topic: 'Reading & Films',
    examinerTip: 'Khi dự đoán tương lai, dùng "is likely to", "might", "I doubt that" thay cho chỉ "will".',
    questions: [
      {
        question: 'Do people read less than they used to?',
        modelAnswer: 'They probably read fewer books, but not fewer words. We spend hours reading messages and articles on our phones. What has declined, I think, is the habit of concentrating on one long text from beginning to end.',
        translation: 'Có lẽ họ đọc ít sách hơn, nhưng không ít chữ hơn. Chúng ta dành hàng giờ đọc tin nhắn và bài viết trên điện thoại. Thứ giảm đi, theo tôi, là thói quen tập trung vào một văn bản dài từ đầu đến cuối.',
        keyVocab: ['spend hours reading', 'what has declined', 'from beginning to end'],
      },
      {
        question: 'Why are films based on books sometimes disappointing?',
        modelAnswer: 'A film lasts about two hours, so a lot of detail has to be cut. Readers have also imagined the characters in their own way, and no actor can live up to that. Still, a good film can encourage people to pick up the book.',
        translation: 'Một bộ phim dài khoảng hai tiếng nên phải cắt nhiều chi tiết. Người đọc cũng đã tự hình dung nhân vật theo cách riêng, không diễn viên nào đáp ứng nổi. Dù vậy, một bộ phim hay có thể khiến người ta tìm đọc cuốn sách.',
        keyVocab: ['has to be cut', 'live up to that', 'encourage people to'],
      },
      {
        question: 'Will printed books disappear in the future?',
        modelAnswer: 'I doubt that they will disappear entirely. Electronic books are lighter and cheaper, so textbooks are likely to go digital first. Many people, however, enjoy holding a real book and do not want to look at yet another screen before bed.',
        translation: 'Tôi không nghĩ chúng sẽ biến mất hoàn toàn. Sách điện tử nhẹ và rẻ hơn nên sách giáo khoa có thể chuyển sang bản số trước. Nhưng nhiều người thích cầm cuốn sách thật và không muốn nhìn thêm một màn hình nữa trước khi ngủ.',
        keyVocab: ['disappear entirely', 'are likely to', 'yet another screen'],
      },
    ],
  },
]
