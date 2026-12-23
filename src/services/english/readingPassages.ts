import type { ReadingDrillPassage } from './readingLab'

/**
 * Written for this app. The dates and figures were checked in December 2026 against NobelPrize.org, WHO, NOAA, the British Museum,
 * transportgeography.org and the paper by Roediger & Karpicke (2006). Keep the quotes word for word: a test looks for them in the text.
 */
export const MORE_PASSAGES: ReadingDrillPassage[] = [
  {
    id: 'rd-pass-3',
    title: 'The Dance Language of Honeybees',
    academicField: 'Animal Behaviour & Biology',
    passage: `When a honeybee discovers a rich source of food, she does not keep the news to herself. After returning to the hive, she performs a series of movements on the surface of the honeycomb, and other workers gather around to follow her. The Austrian scientist Karl von Frisch spent decades studying these movements and concluded that they were a form of communication. In 1973 he shared the Nobel Prize in Physiology or Medicine with two other researchers of animal behaviour, Konrad Lorenz and Nikolaas Tinbergen.
Von Frisch described two main patterns. If the food is close to the hive, the bee runs in small circles, a pattern known as the round dance. If the food is further away, she performs the waggle dance: she runs in a straight line while shaking her body from side to side, then circles back and repeats the run. The energy of the shaking is linked to distance, with livelier dancing indicating a closer source.
The direction of the straight run also carries meaning. The dance normally takes place in the darkness of the hive, on a comb that hangs vertically, so the bee cannot simply point at the food. Instead, she uses gravity as a reference. A run straight up the comb means that the food lies in the direction of the sun, while a run at an angle to the vertical shows how far to the left or right of the sun the other bees should fly. Even when the sun itself is hidden, bees can work out its position from polarized light in a patch of blue sky.`,
    questions: [
      {
        id: 'q1',
        statement: 'Karl von Frisch was the only winner of the 1973 Nobel Prize in Physiology or Medicine.',
        correct: 'FALSE',
        explanation: 'Bài viết ông "shared" (chia sẻ) giải với hai nhà nghiên cứu khác là Konrad Lorenz và Nikolaas Tinbergen, nên ông không phải người duy nhất nhận giải.',
        referenceQuote: 'he shared the Nobel Prize in Physiology or Medicine with two other researchers',
      },
      {
        id: 'q2',
        statement: 'A bee that has found food near the hive performs the',
        correct: 'A',
        options: ['round dance', 'waggle dance', 'straight run', 'vertical climb'],
        explanation: 'Đoạn 2: nếu thức ăn ở gần tổ, ong chạy thành những vòng tròn nhỏ, gọi là "round dance". "Waggle dance" dùng khi thức ăn ở xa hơn.',
        referenceQuote: 'If the food is close to the hive, the bee runs in small circles, a pattern known as the round dance',
      },
      {
        id: 'q3',
        statement: 'Inside the dark hive, the dancing bee uses ___ as a reference to show direction.',
        correct: 'gravity',
        answers: ['gravity'],
        explanation: 'Đoạn 3: trong tổ tối, ong không thể chỉ thẳng về phía thức ăn mà dùng trọng lực ("gravity") làm mốc.',
        referenceQuote: 'Instead, she uses gravity as a reference',
      },
      {
        id: 'q4',
        statement: 'Bees are able to locate the sun even when they cannot see it directly.',
        correct: 'TRUE',
        explanation: 'Câu cuối: ngay cả khi mặt trời bị che, ong vẫn suy ra vị trí của nó từ ánh sáng phân cực.',
        referenceQuote: 'Even when the sun itself is hidden, bees can work out its position from polarized light',
      },
      {
        id: 'q5',
        statement: 'Young bees need several weeks of practice before they can dance correctly.',
        correct: 'NOT GIVEN',
        explanation: 'Bài không nói gì về việc ong non học múa hay mất bao lâu để múa đúng.',
        referenceQuote: '',
      },
    ],
  },
  {
    id: 'rd-pass-4',
    title: 'The Box That Changed World Trade',
    academicField: 'Economic History & Transport',
    passage: `Until the middle of the twentieth century, most goods travelled by sea as separate items: sacks, barrels, crates and bundles. Teams of dock workers carried each piece on and off the ship by hand, and a vessel could spend as long in port as it did at sea. The work was slow and expensive, and goods were easily damaged or stolen along the way.
Malcom McLean, the owner of an American trucking company, believed that the real problem was not the ship but the handling. If the whole body of a truck could be lifted onto a vessel, the cargo inside would never need to be touched. On 26 April 1956, a converted oil tanker called the Ideal X left Newark, New Jersey, carrying 58 metal containers. A few days later it arrived in Houston, Texas, where trucks were waiting to collect the boxes and drive them to their destinations.
The savings were remarkable. Loading loose cargo by hand cost more than five dollars a ton at the time, whereas loading the containers cost less than twenty cents a ton. The idea did not succeed overnight, however. Ports had to invest in large cranes and wide storage yards, and companies had to agree on standard sizes so that the same box could move between ships, trains and trucks anywhere in the world. Once those standards were in place, distance became a much smaller part of the price of a product, and factories no longer had to be close to their customers.`,
    questions: [
      {
        id: 'q1',
        statement: 'Before containers were introduced, ships could spend a long time in port.',
        correct: 'TRUE',
        explanation: 'Đoạn 1: một con tàu có thể nằm ở cảng lâu ngang với thời gian đi trên biển.',
        referenceQuote: 'a vessel could spend as long in port as it did at sea',
      },
      {
        id: 'q2',
        statement: 'What did McLean think was the main problem with sea transport?',
        correct: 'C',
        options: ['The speed of the ships', 'The price of fuel', 'The way goods were handled', 'The shortage of truck drivers'],
        explanation: 'Đoạn 2: McLean cho rằng vấn đề thật sự không phải con tàu mà là khâu bốc dỡ ("handling").',
        referenceQuote: 'believed that the real problem was not the ship but the handling',
      },
      {
        id: 'q3',
        statement: 'The Ideal X was specially built to carry containers.',
        correct: 'FALSE',
        explanation: 'Ideal X là một tàu chở dầu được cải tạo lại ("a converted oil tanker"), không phải tàu đóng mới để chở container.',
        referenceQuote: 'a converted oil tanker called the Ideal X',
      },
      {
        id: 'q4',
        statement: 'McLean became the richest businessman in the United States because of his invention.',
        correct: 'NOT GIVEN',
        explanation: 'Bài chỉ nói ông là chủ một công ty xe tải, không nói gì về tài sản của ông sau này.',
        referenceQuote: '',
      },
      {
        id: 'q5',
        statement: 'Companies had to agree on standard ___ before containers could be used worldwide.',
        correct: 'sizes',
        answers: ['sizes'],
        explanation: 'Đoạn 3: các công ty phải thống nhất kích thước chuẩn ("standard sizes") để cùng một thùng đi được trên tàu biển, tàu hỏa và xe tải.',
        referenceQuote: 'companies had to agree on standard sizes',
      },
    ],
  },
  {
    id: 'rd-pass-5',
    title: 'How Smallpox Was Defeated',
    academicField: 'Medicine & Public Health',
    passage: `Smallpox was one of the most feared diseases in history. It spread from person to person, killed a large share of those who caught it and left many survivors with permanent scars. Today it exists only in a small number of secure laboratories, and it remains the only human disease that has been completely eradicated.
The first step towards this success was taken in 1796, when the English doctor Edward Jenner tested a popular belief that milkmaids who had caught cowpox, a mild infection, did not get smallpox. He showed that material taken from a cowpox sore could protect a person against the far more dangerous disease. The word "vaccine" itself comes from vacca, the Latin word for cow.
Although vaccination gradually removed smallpox from wealthier countries, it remained common in many other parts of the world. In 1967 the World Health Organization began an intensified programme to eliminate it everywhere. Vaccinating every person on Earth was not realistic, so health workers increasingly relied on a different approach. They searched for new cases, isolated the patients and then vaccinated the people around them. This method, known as ring vaccination, stopped the virus from finding new victims.
The strategy was helped by the nature of the disease. Smallpox had no animal host in which it could hide, and its rash made patients easy to recognise. The last person to catch the disease naturally was a hospital cook in Somalia, in 1977. In May 1980, the World Health Assembly announced that the world was free of smallpox.`,
    questions: [
      {
        id: 'q1',
        statement: 'Several human diseases have now been completely eradicated.',
        correct: 'FALSE',
        explanation: 'Đoạn 1 khẳng định đậu mùa là bệnh duy nhất ở người đã bị xóa sổ hoàn toàn.',
        referenceQuote: 'it remains the only human disease that has been completely eradicated',
      },
      {
        id: 'q2',
        statement: 'Jenner showed that people could be protected by material taken from a ___ sore.',
        correct: 'cowpox',
        answers: ['cowpox'],
        explanation: 'Đoạn 2: chất lấy từ vết loét đậu bò ("cowpox sore") giúp bảo vệ người khỏi bệnh đậu mùa.',
        referenceQuote: 'material taken from a cowpox sore could protect a person',
      },
      {
        id: 'q3',
        statement: 'In ring vaccination, health workers vaccinated',
        correct: 'B',
        options: ['everyone in the country', 'the people around each patient', 'only hospital staff', 'only children under five'],
        explanation: 'Đoạn 3: họ tìm ca bệnh mới, cách ly bệnh nhân rồi tiêm cho những người xung quanh.',
        referenceQuote: 'isolated the patients and then vaccinated the people around them',
      },
      {
        id: 'q4',
        statement: 'The rash caused by smallpox helped health workers to identify patients.',
        correct: 'TRUE',
        explanation: 'Đoạn 4: vết phát ban khiến bệnh nhân dễ được nhận ra.',
        referenceQuote: 'its rash made patients easy to recognise',
      },
      {
        id: 'q5',
        statement: 'The programme that began in 1967 cost more than experts had expected.',
        correct: 'NOT GIVEN',
        explanation: 'Bài không nhắc gì đến chi phí của chương trình.',
        referenceQuote: '',
      },
    ],
  },
  {
    id: 'rd-pass-6',
    title: 'When Corals Turn White',
    academicField: 'Marine Science & Environment',
    passage: `Coral reefs are often mistaken for rocks or plants, but they are built by animals. Each coral is a colony of tiny creatures called polyps, which take minerals from the water to form a hard skeleton. Over long periods, these skeletons build up into reefs that shelter an extraordinary variety of fish and other marine life and protect coastlines from storm waves.
Many corals depend on a partnership with microscopic algae that live inside their tissues. The algae use sunlight to produce food and share much of it with the coral. In return, the coral gives them a protected place to live. The algae are also responsible for most of the bright colours that attract divers to healthy reefs.
This partnership breaks down when conditions become stressful, most commonly because the water is too warm. The corals push out their algae, and the white skeleton becomes visible through the transparent tissue. This process is called bleaching. Unusually cold water, pollution and too much sunlight can have the same effect.
A bleached coral is not dead. If the water cools quickly enough, the algae can return and the coral may recover. However, it has lost its main source of food, and if the stress continues for several months it is likely to die. Even when new corals settle on a damaged reef, rebuilding it is a slow process. For this reason, scientists argue that reducing local threats, such as pollution, can improve the chances of recovery, although it cannot replace action on rising ocean temperatures.`,
    questions: [
      {
        id: 'q1',
        statement: 'Coral reefs are formed by living animals.',
        correct: 'TRUE',
        explanation: 'Đoạn 1: rạn san hô hay bị nhầm là đá hoặc cây, nhưng thật ra do động vật tạo nên.',
        referenceQuote: 'they are built by animals',
      },
      {
        id: 'q2',
        statement: 'What do the algae receive from the coral?',
        correct: 'D',
        options: ['Bright colours', 'Minerals for a skeleton', 'Most of their food', 'A protected place to live'],
        explanation: 'Đoạn 2: tảo chia sẻ thức ăn cho san hô, đổi lại san hô cho tảo một nơi sống được che chở.',
        referenceQuote: 'the coral gives them a protected place to live',
      },
      {
        id: 'q3',
        statement: 'Bleaching happens only when the water is too warm.',
        correct: 'FALSE',
        explanation: 'Nước quá ấm là nguyên nhân thường gặp nhất, nhưng nước lạnh bất thường, ô nhiễm và quá nhiều nắng cũng gây ra hiện tượng này.',
        referenceQuote: 'Unusually cold water, pollution and too much sunlight can have the same effect',
      },
      {
        id: 'q4',
        statement: 'After bleaching, the white ___ of the coral can be seen.',
        correct: 'skeleton',
        answers: ['skeleton'],
        explanation: 'Đoạn 3: khi san hô đẩy tảo ra, bộ xương trắng ("white skeleton") hiện ra qua lớp mô trong suốt.',
        referenceQuote: 'the white skeleton becomes visible through the transparent tissue',
      },
      {
        id: 'q5',
        statement: 'Reefs near large cities bleach more often than remote reefs.',
        correct: 'NOT GIVEN',
        explanation: 'Bài có nhắc ô nhiễm nhưng không so sánh rạn gần thành phố với rạn ở xa.',
        referenceQuote: '',
      },
    ],
  },
  {
    id: 'rd-pass-7',
    title: 'The Stone That Unlocked Ancient Egypt',
    academicField: 'Archaeology & Linguistics',
    passage: `In 1799, French soldiers who were repairing a fort near the Egyptian town of Rashid, known to Europeans as Rosetta, came across a broken slab of dark stone covered in writing. An officer realised that it might be important, because the same surface carried three different kinds of script. After the French army was defeated, the stone passed to the British, and it has been kept at the British Museum in London since 1802.
The text itself is not especially exciting. It is an official decree issued by a council of priests in 196 BC in support of the young king Ptolemy V. What makes the stone valuable is that the decree is repeated in hieroglyphs, the script of temples and monuments, in Demotic, the everyday script of the period, and in ancient Greek. Scholars could still read Greek, so they had a key to the other two.
Progress was nevertheless slow. For centuries, people had assumed that hieroglyphs were purely symbolic pictures that expressed ideas. The English scientist Thomas Young took an important step when he showed that some of the signs spelled the sounds of a royal name, Ptolemy. The French scholar Jean-François Champollion went further. He had studied Coptic, a later form of the Egyptian language, and he used this knowledge to demonstrate that hieroglyphs recorded the sounds of Egyptian as well as ideas. He announced his discovery in September 1822, and for the first time in many centuries the inscriptions of ancient Egypt could be read.`,
    questions: [
      {
        id: 'q1',
        statement: 'The Rosetta Stone was found by archaeologists who were looking for ancient texts.',
        correct: 'FALSE',
        explanation: 'Người tìm thấy là lính Pháp đang sửa một pháo đài, không phải các nhà khảo cổ.',
        referenceQuote: 'French soldiers who were repairing a fort',
      },
      {
        id: 'q2',
        statement: 'Why was the stone so useful to scholars?',
        correct: 'A',
        options: ['It repeated one text in a language they could read', 'It described how hieroglyphs were invented', 'It was the oldest text in Egypt', 'It listed the names of all the kings'],
        explanation: 'Đoạn 2: cùng một sắc lệnh được viết bằng ba loại chữ, trong đó có tiếng Hy Lạp mà các học giả vẫn đọc được.',
        referenceQuote: 'Scholars could still read Greek, so they had a key to the other two',
      },
      {
        id: 'q3',
        statement: 'The everyday script on the stone is called ___.',
        correct: 'Demotic',
        answers: ['Demotic'],
        explanation: 'Đoạn 2: Demotic là loại chữ dùng hằng ngày trong thời kỳ đó.',
        referenceQuote: 'in Demotic, the everyday script of the period',
      },
      {
        id: 'q4',
        statement: "Champollion's knowledge of Coptic helped him to understand hieroglyphs.",
        correct: 'TRUE',
        explanation: 'Đoạn 3: ông đã học tiếng Copt, một dạng về sau của tiếng Ai Cập, và dùng kiến thức này để chứng minh cách hoạt động của chữ tượng hình.',
        referenceQuote: 'He had studied Coptic, a later form of the Egyptian language, and he used this knowledge',
      },
      {
        id: 'q5',
        statement: 'Young and Champollion worked together for several years.',
        correct: 'NOT GIVEN',
        explanation: 'Bài kể phần đóng góp của từng người nhưng không nói họ có làm việc cùng nhau hay không.',
        referenceQuote: '',
      },
    ],
  },
  {
    id: 'rd-pass-8',
    title: 'Why Testing Yourself Works',
    academicField: 'Psychology & Education',
    passage: `Most students prepare for an examination by reading their notes again and again. The method feels comfortable, because the material becomes more familiar each time. Research in psychology, however, suggests that familiarity is a poor guide to what we will be able to remember later.
In a study published in 2006, Henry Roediger and Jeffrey Karpicke asked students to read short passages on scientific topics. Some students then read the passage a second time, while others put it away and wrote down as much as they could recall. All of them later took a final test. When this test was given after only five minutes, the students who had read the passage again did better. When it was given two days or a week later, the result was reversed: those who had practised recalling the passage remembered more.
The researchers' explanation is that a test does not simply measure memory; it also changes it. Bringing information back to mind is an effort, and that effort appears to strengthen the memory in a way that further reading does not. The effect was found even though the students received no feedback on their first attempt.
The finding has practical value for learners. Closing the book and trying to explain an idea, answering questions or using flashcards may feel harder than reading, and progress may seem slower at first. Yet the evidence indicates that this difficulty is useful, particularly when the examination is not tomorrow but several days or weeks away.`,
    questions: [
      {
        id: 'q1',
        statement: 'Feeling familiar with the material is a reliable sign that it will be remembered.',
        correct: 'FALSE',
        explanation: 'Đoạn 1: cảm giác quen thuộc là thước đo kém ("a poor guide") cho việc sau này nhớ được gì.',
        referenceQuote: 'familiarity is a poor guide to what we will be able to remember later',
      },
      {
        id: 'q2',
        statement: 'Which students did better on the test after five minutes?',
        correct: 'B',
        options: ['Those who had written down what they recalled', 'Those who had read the passage again', 'Those who had received feedback', 'Those who had read more slowly'],
        explanation: 'Đoạn 2: khi kiểm tra chỉ sau 5 phút, nhóm đọc lại làm tốt hơn. Kết quả đảo ngược sau hai ngày hoặc một tuần.',
        referenceQuote: 'the students who had read the passage again did better',
      },
      {
        id: 'q3',
        statement: 'The students were not told how well they had done on their first attempt at recalling the text.',
        correct: 'TRUE',
        explanation: 'Đoạn 3: sinh viên không nhận được phản hồi nào ("no feedback") sau lần nhớ lại đầu tiên.',
        referenceQuote: 'the students received no feedback on their first attempt',
      },
      {
        id: 'q4',
        statement: 'According to the researchers, a test does not only measure memory but also ___ it.',
        correct: 'changes',
        answers: ['changes'],
        explanation: 'Đoạn 3: bài kiểm tra không chỉ đo trí nhớ mà còn làm thay đổi trí nhớ ("it also changes it").',
        referenceQuote: 'a test does not simply measure memory; it also changes it',
      },
      {
        id: 'q5',
        statement: 'Flashcards are more effective than explaining an idea aloud.',
        correct: 'NOT GIVEN',
        explanation: 'Bài nêu cả hai cách làm ví dụ nhưng không so sánh cách nào hiệu quả hơn.',
        referenceQuote: '',
      },
    ],
  },
]
