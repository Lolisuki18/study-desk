import type { ParaphraseDrill, WritingPrompt } from './writingLab'

// Written for this app: the figures of the Task 1 charts are made up, and the samples only use what the chart shows.
const TASK1 = { taskType: 'Task 1', targetWordCount: 150, recommendedMinutes: 20 } as const
const TASK2 = { taskType: 'Task 2', targetWordCount: 250, recommendedMinutes: 40 } as const
const SUMMARISE = 'Summarise the information by selecting and reporting the main features, and make comparisons where relevant.'

export const MORE_WRITING_PROMPTS: WritingPrompt[] = [
  {
    ...TASK1,
    id: 'wp-task1-attractions',
    title: 'Visitors to Three Attractions (2005-2025)',
    prompt: `The line graph below shows the number of visitors to three attractions in one city between 2005 and 2025. ${SUMMARISE}`,
    chart: {
      type: 'line',
      title: 'Visitors to three attractions in one city',
      unit: 'thousands of visitors per year',
      step: 50,
      categories: ['2005', '2010', '2015', '2020', '2025'],
      series: [
        { name: 'Museum', values: [120, 150, 190, 230, 260] },
        { name: 'Zoo', values: [240, 220, 200, 170, 140] },
        { name: 'Art gallery', values: [60, 70, 65, 80, 90] },
      ],
    },
    band8Sample: `The line graph shows how many people visited three attractions in one city, a museum, a zoo and an art gallery, between 2005 and 2025.

Overall, the museum and the zoo moved in opposite directions. The museum more than doubled its visitors and became the most popular attraction, while the zoo lost a large share of its audience. The gallery grew only modestly and remained the least visited place throughout the period.

In 2005, the zoo was by far the most popular choice, with 240,000 visitors, twice as many as the museum. Its figure then fell in every interval, reaching 200,000 in 2015 and 140,000 in 2025. The museum followed the opposite pattern. Visitor numbers rose steadily from 120,000 to 190,000 in the first ten years, overtook those of the zoo between 2015 and 2020, and ended the period at 260,000.

The art gallery attracted far fewer people. It received 60,000 visitors in 2005 and, apart from a slight dip to 65,000 in 2015, the figure crept up to 90,000 by 2025. Even at this peak, the gallery drew only about a third of the museum's audience.`,
    modelHighlights: ['moved in opposite directions', 'more than doubled', 'by far the most popular choice', 'rose steadily', 'a slight dip', 'crept up to'],
  },
  {
    ...TASK1,
    id: 'wp-task1-leisure',
    title: 'Weekly Leisure Time by Age Group',
    prompt: `The table below shows the average number of hours per week that people in three age groups spent on four leisure activities. ${SUMMARISE}`,
    chart: {
      type: 'table',
      title: 'Time spent on four leisure activities',
      unit: 'average hours per week',
      step: 5,
      categories: ['TV and video', 'Social media', 'Exercise', 'Reading'],
      series: [
        { name: 'Aged 16-24', values: [14, 16, 5, 2] },
        { name: 'Aged 25-49', values: [12, 8, 3, 3] },
        { name: 'Aged 50+', values: [21, 4, 4, 7] },
      ],
    },
    band8Sample: `The table compares the average number of hours per week that three age groups spent on four leisure activities.

Overall, screen-based activities took up most free time in every group. However, the youngest people preferred social media, whereas the other two groups spent more time watching TV and video. Exercise showed the smallest differences between the groups.

People aged 16 to 24 spent 16 hours a week on social media, which was twice the figure for those aged 25 to 49 and four times that for people aged 50 and over. The pattern for television was different. The oldest group watched the most, at 21 hours, compared with 14 hours among the youngest and only 12 hours in the middle group.

The remaining two activities received far less attention. Reading increased with age, from just 2 hours in the youngest group to 3 hours and then 7 hours in the oldest. Exercise ranged only from 3 to 5 hours, with the youngest group the most active and those aged 25 to 49 the least. As a result, the middle group had the lowest total, at 26 hours, against 37 and 36 for the younger and older groups respectively.`,
    modelHighlights: ['took up most free time', 'twice the figure for', 'received far less attention', 'increased with age', 'ranged only from', 'respectively'],
  },
  {
    ...TASK1,
    id: 'wp-task1-commuting',
    title: 'How People Travel to Work in Four Towns',
    prompt: `The bar chart below shows how people in four towns travelled to work in 2024. ${SUMMARISE}`,
    chart: {
      type: 'bar',
      title: 'Travel to work in four towns, 2024',
      unit: '% of commuters',
      step: 20,
      categories: ['Town A', 'Town B', 'Town C', 'Town D'],
      series: [
        { name: 'Car', values: [62, 45, 30, 55] },
        { name: 'Public transport', values: [25, 40, 38, 15] },
        { name: 'Walking or cycling', values: [13, 15, 32, 30] },
      ],
    },
    band8Sample: `The bar chart compares how people in four towns travelled to work in 2024, dividing journeys into three types: car, public transport, and walking or cycling.

Overall, the car was the most common choice in three of the four towns, the exception being Town C, where public transport came first. Walking or cycling was the least popular option only in Towns A and B.

Dependence on the car was strongest in Town A, where 62 percent of commuters drove, more than twice the proportion in Town C. Town D also relied heavily on cars, at 55 percent, while the figure in Town B was 45 percent, only slightly ahead of public transport at 40 percent.

Public transport was used least in Town D, by just 15 percent of commuters, although twice as many people there walked or cycled. Town C had the most balanced pattern. Its three figures ranged only from 30 to 38 percent, and it recorded the highest share of people travelling on foot or by bicycle, at 32 percent. By contrast, this option accounted for only 13 percent in Town A and 15 percent in Town B.`,
    modelHighlights: ['the exception being', 'more than twice the proportion', 'relied heavily on', 'only slightly ahead of', 'the most balanced pattern', 'accounted for only'],
  },
  {
    ...TASK1,
    id: 'wp-task1-waste',
    title: 'What Happens to Household Waste (2010-2025)',
    prompt: `The bar chart below shows how household waste was treated in one city in four years between 2010 and 2025. ${SUMMARISE}`,
    chart: {
      type: 'bar',
      title: 'Treatment of household waste in one city',
      unit: 'thousands of tonnes',
      step: 20,
      categories: ['2010', '2015', '2020', '2025'],
      series: [
        { name: 'Landfill', values: [80, 65, 40, 25] },
        { name: 'Recycled', values: [20, 35, 50, 60] },
        { name: 'Burned for energy', values: [10, 15, 25, 30] },
      ],
    },
    band8Sample: `The bar chart illustrates what happened to household waste in one city in four years between 2010 and 2025, measured in thousands of tonnes.

Overall, the amount sent to landfill fell sharply, while both recycling and burning for energy rose. By the end of the period, recycling had become the main method of treatment, although the total quantity of waste hardly changed.

In 2010, landfill was clearly dominant. The city buried 80,000 tonnes, which was four times the amount it recycled and eight times the amount it burned. This figure then dropped to 65,000 tonnes in 2015 and 40,000 tonnes in 2020, before reaching 25,000 tonnes in 2025, less than a third of its original level.

Recycling moved in the opposite direction. It grew from 20,000 to 50,000 tonnes in the first ten years, overtaking landfill by 2020, and stood at 60,000 tonnes in 2025. Burning waste for energy started from the lowest point but tripled over the period, from 10,000 to 30,000 tonnes, and it also exceeded landfill in the final year. The total, however, remained between 110,000 and 115,000 tonnes throughout.`,
    modelHighlights: ['fell sharply', 'the main method of treatment', 'hardly changed', 'clearly dominant', 'less than a third of its original level', 'tripled over the period'],
  },
  {
    ...TASK2,
    id: 'wp-task2-remote',
    title: 'Working from Home',
    prompt: 'In many countries, more people are working from home instead of travelling to an office. Do the advantages of this trend outweigh the disadvantages?',
    band8Sample: `Remote work, once a rare privilege, has become an ordinary arrangement for many office employees. Although it can weaken relationships between colleagues, I believe that its benefits are greater for most workers and employers.

The strongest argument for working from home is the time it saves. An employee who no longer commutes may gain an hour or more every day, which can be spent on sleep, exercise or family life. This is particularly valuable for parents, who can collect their children from school without giving up a full-time job. Employers benefit as well. They can rent smaller offices and hire capable people who live in other regions, rather than choosing only from candidates nearby.

There are, however, genuine drawbacks. New employees often learn by watching experienced colleagues and asking quick questions, and this informal support is difficult to reproduce on a screen. Some people also feel isolated, or find that work spreads into the evening because there is no clear boundary between the office and the home. In small apartments, simply finding a quiet place to concentrate can be a problem.

Nevertheless, most of these difficulties can be reduced by sensible management. A company can bring its staff together on two fixed days a week, assign a mentor to each newcomer, and agree that messages sent after working hours do not need an immediate reply. The time lost in traffic, by contrast, cannot be recovered by any policy as long as daily attendance is required.

In conclusion, working from home does create problems of isolation and training, but these can be managed with a mixed schedule. The savings in time and money, together with a wider choice of jobs, make it a positive development overall.`,
    modelHighlights: ['a rare privilege', 'genuine drawbacks', 'informal support', 'no clear boundary between', 'sensible management', 'a mixed schedule'],
  },
  {
    ...TASK2,
    id: 'wp-task2-traffic',
    title: 'Traffic Congestion in Cities',
    prompt: 'Traffic congestion is a serious problem in many large cities. What are the causes of this problem, and what measures could be taken to solve it?',
    band8Sample: `Drivers in many large cities spend a considerable part of the day waiting in queues of vehicles. This essay will examine the main causes of congestion and suggest some measures that could reduce it.

The first cause is the way cities have grown. Homes are often built on the outskirts, where land is cheaper, while offices and universities remain in the centre. As a result, thousands of people have to make the same journey at the same time. A second cause is the lack of attractive alternatives. If buses are crowded, slow and unreliable, those who can afford a car or a motorbike will naturally prefer it, and every additional vehicle makes the buses slower still.

The most effective response is therefore to improve public transport before restricting private vehicles. Separate bus lanes are relatively cheap and allow passengers to overtake the traffic, which gives drivers a visible reason to change their habits. Once a reliable service exists, the city can charge drivers who enter the centre at peak times and spend the income on further improvements. Introducing the charge first would simply punish people who have no other option.

Longer-term planning matters too. If new residential areas include schools, clinics, shops and workplaces, many daily trips will become short enough to walk or cycle. Employers can also help by allowing staff to start at different times, so that demand is spread across the morning.

In conclusion, congestion results mainly from the distance between homes and workplaces and from weak public transport. Better buses, followed by fair charges for driving and more balanced neighbourhoods, would tackle the problem at its source rather than only moving it to another street.`,
    modelHighlights: ['on the outskirts', 'the lack of attractive alternatives', 'relatively cheap', 'at peak times', 'longer-term planning', 'tackle the problem at its source'],
  },
  {
    ...TASK2,
    id: 'wp-task2-history',
    title: 'History or Science at School',
    prompt: 'Some people believe that schools should spend less time on history and more time on science and technology. To what extent do you agree or disagree?',
    band8Sample: `As economies depend increasingly on technology, some people argue that history deserves less space in the school timetable. I understand the reasons for this view, but I largely disagree with it, because the two subjects develop different abilities that students need equally.

Supporters of more science make a reasonable point. Many growing industries need people who understand data, engineering and biology, and a student who falls behind in mathematics at school will find it hard to catch up later. It is also true that history has sometimes been taught as a long list of dates, which pupils memorise for an examination and forget soon afterwards.

However, this is a criticism of poor teaching rather than of the subject itself. When history is taught well, students compare sources that contradict each other, ask who wrote them and why, and build an argument from incomplete evidence. These habits are valuable in everyday life, where people constantly have to judge whether a piece of news is reliable. A science lesson trains students to test ideas in controlled conditions, but it rarely prepares them for questions that cannot be settled by an experiment.

Furthermore, scientific progress raises issues that are not purely technical. Decisions about new medicines or new forms of energy affect different groups in different ways, and earlier societies faced similar choices. Citizens who know nothing about those experiences are more likely to repeat old mistakes with more powerful tools.

In conclusion, although science should have a strong place in every school, it should not gain that place at the expense of history. A better solution would be to teach both subjects in a more demanding way, with less memorising and more reasoning.`,
    modelHighlights: ['falls behind in', 'sources that contradict each other', 'incomplete evidence', 'in controlled conditions', 'not purely technical', 'at the expense of'],
  },
  {
    ...TASK2,
    id: 'wp-task2-tourism',
    title: 'Tourism and Local Communities',
    prompt: 'More and more tourists are visiting small towns and villages rather than big cities. Why is this happening? Is it a positive or a negative development for local people?',
    band8Sample: `Travellers who once went straight to famous capitals are now choosing quiet towns and villages instead. This essay will explain why this is happening and argue that the change is positive for local people, provided that it is carefully controlled.

Two reasons stand out. The first is that well-known cities have become crowded and expensive, so visitors look for places where they can relax without queuing for every attraction. The second is the influence of the internet. A single photograph of a waterfall or an old market can make a remote village famous, and booking websites allow a family with one spare room to find guests from the other side of the world.

For residents, the most obvious benefit is income. Guesthouses, restaurants and guided walks create jobs in areas where young people often have to leave in order to find work. Tourism can also give traditional crafts a new market, which encourages the next generation to learn them. In addition, roads and internet connections that are improved for visitors serve the local population all year round.

These gains are not guaranteed, however. If too many people arrive at once, water supplies and narrow streets cannot cope, and the price of housing may rise beyond the reach of local families. The place may then lose the calm atmosphere that attracted visitors originally. For this reason, towns should limit the number of rooms for rent and use part of the income from tourism to maintain public services.

In conclusion, people are turning to smaller destinations because cities are crowded and because the internet has made hidden places visible. As long as numbers are kept under control, this trend offers rural communities more opportunities than problems.`,
    modelHighlights: ['provided that it is carefully controlled', 'stand out', 'traditional crafts', 'all year round', 'beyond the reach of', 'kept under control'],
  },
  {
    ...TASK2,
    id: 'wp-task2-advertising',
    title: 'Advertising Aimed at Children',
    prompt: 'Some people think that all advertising aimed at children should be banned. To what extent do you agree or disagree?',
    band8Sample: `Children see advertisements on television, in games and between the videos they watch online. While I do not support a complete ban, I agree that advertising aimed at young children should be strictly limited.

The main reason for control is that children are not equal to adults as consumers. A child of six may not realise that a cheerful cartoon character is trying to sell something, and will simply believe that the product is as good as it looks. Companies understand this very well, and some of them promote sweets, sugary drinks and expensive toys to an audience that cannot judge the message. The pressure then falls on parents, who must either refuse constantly or spend money they would prefer to save.

On the other hand, banning everything would go too far. Not all advertising is harmful: campaigns for books, museums, sports clubs or road safety can be useful to families. Income from advertising also pays for many free programmes and websites, and without it, producers might reduce the amount of content made for children. Moreover, teenagers are old enough to learn how persuasion works, and they need some experience of it before they start to manage their own money.

A reasonable compromise would depend on age and on the product. Governments could prohibit advertisements for unhealthy food during programmes for young children, and require online advertisements to be clearly marked. Schools, for their part, could teach pupils to ask who created a message and what that person wants.

In conclusion, a total ban would remove useful information along with the harmful kind. Firm rules for the youngest viewers, combined with education for older ones, would protect children more effectively.`,
    modelHighlights: ['strictly limited', 'cannot judge the message', 'would go too far', 'how persuasion works', 'a reasonable compromise', 'for their part'],
  },
  {
    ...TASK2,
    id: 'wp-task2-buildings',
    title: 'Old Buildings or New Ones',
    prompt: 'Some people think that old buildings should be protected, while others believe they should be replaced with modern ones. Discuss both views and give your own opinion.',
    band8Sample: `In many growing cities, old buildings stand on land that developers would like to use. Some people want these buildings to be preserved, whereas others would rather see modern ones in their place. In my view, the best policy is to protect those with real value and to find new uses for them.

Those who favour replacement usually have practical concerns. Older structures can be expensive to heat, difficult to repair and inaccessible to people who use wheelchairs. Where housing is scarce, a modern apartment block can offer homes to many more families than the low houses that stood there before. From this point of view, keeping a damaged building only because of its age seems unfair to those who need somewhere to live.

Those who support protection reply that a city is more than a collection of useful spaces. Old streets show how earlier generations lived and worked, and they give a place a character that visitors and residents both recognise. Once a historic building has been demolished, it cannot be brought back, and a copy never has the same meaning. There is an environmental argument as well, since repairing a solid structure generally uses fewer new materials than constructing another one.

I believe that these views can be combined. Not every old building is worth saving, so independent experts should decide which ones have historical or artistic importance. Those that qualify need not become empty museums. A former factory can be converted into apartments, a library or small offices, with lifts and insulation added inside while the outer walls remain unchanged.

In conclusion, although cities must provide modern homes, they should not destroy their past in the process. Careful selection and creative reuse allow a city to develop without losing its identity.`,
    modelHighlights: ['practical concerns', 'where housing is scarce', 'a collection of useful spaces', 'worth saving', 'can be converted into', 'creative reuse'],
  },
]

export const MORE_PARAPHRASE_DRILLS: ParaphraseDrill[] = [
  {
    id: 'para-4',
    original: 'The number of tourists increased quickly between 2010 and 2015.',
    strategy: 'Đổi động từ thành danh từ',
    modelAnswer: 'There was a rapid increase in tourist numbers between 2010 and 2015.',
    keyElements: ['There was a rapid increase in', 'tourist numbers'],
    explanation: 'Đổi "increased quickly" (động từ + trạng từ) thành "a rapid increase" (tính từ + danh từ), mở câu bằng "There was".',
  },
  {
    id: 'para-5',
    original: 'People in cities use more water than people in villages.',
    strategy: 'Đổi cấu trúc so sánh',
    modelAnswer: 'Water consumption is higher in urban areas than in rural ones.',
    keyElements: ['Water consumption', 'urban areas', 'rural ones'],
    explanation: 'Đưa "water" lên làm chủ ngữ bằng cụm "water consumption", thay "cities" và "villages" bằng "urban areas" và "rural ones".',
  },
  {
    id: 'para-6',
    original: 'If children read every day, they learn new words more easily.',
    strategy: 'Đổi câu điều kiện thành cụm danh từ',
    modelAnswer: 'Daily reading makes it easier for children to acquire new vocabulary.',
    keyElements: ['Daily reading', 'makes it easier for', 'acquire new vocabulary'],
    explanation: 'Gộp mệnh đề "If children read every day" thành chủ ngữ "Daily reading", rồi dùng cấu trúc "make it easier for someone to do something".',
  },
  {
    id: 'para-7',
    original: 'Although the course was difficult, most students finished it.',
    strategy: 'Đổi mệnh đề nhượng bộ thành cụm danh từ',
    modelAnswer: 'Despite the difficulty of the course, the majority of students completed it.',
    keyElements: ['Despite the difficulty of', 'the majority of students', 'completed'],
    explanation: '"Although" đi với một mệnh đề, còn "despite" đi với danh từ, nên "was difficult" phải đổi thành "the difficulty".',
  },
  {
    id: 'para-8',
    original: 'Companies should let their workers choose when they start work.',
    strategy: 'Dùng câu bị động',
    modelAnswer: 'Employees should be allowed to choose their own starting time.',
    keyElements: ['Employees', 'should be allowed to', 'starting time'],
    explanation: 'Dùng bị động "should be allowed to" để người lao động làm chủ ngữ. "Let" ít dùng ở bị động, nên đổi sang "allow".',
  },
  {
    id: 'para-9',
    original: 'We cannot solve this problem without help from the government.',
    strategy: 'Phủ định kép thành khẳng định',
    modelAnswer: 'Government support is essential if this problem is to be solved.',
    keyElements: ['Government support', 'is essential', 'is to be solved'],
    explanation: '"Cannot ... without" tương đương "is essential". Cấu trúc "if something is to be done" nghĩa là "nếu muốn làm được việc gì".',
  },
  {
    id: 'para-10',
    original: 'Half of the students walked to school and a quarter went by bus.',
    strategy: 'Đổi cách nói số liệu',
    modelAnswer: 'Walking accounted for 50% of journeys to school, while 25% were made by bus.',
    keyElements: ['accounted for', 'while', 'were made by bus'],
    explanation: 'Đổi "half" và "a quarter" thành phần trăm, dùng "account for" cho tỉ lệ. Câu giả định mỗi học sinh ứng với một chuyến đi.',
  },
  {
    id: 'para-11',
    original: 'Some people think that museums should be free for everyone.',
    strategy: 'Viết lại câu mở bài',
    modelAnswer: 'It is sometimes argued that no one should have to pay to enter a museum.',
    keyElements: ['It is sometimes argued that', 'no one should have to pay'],
    explanation: 'Thay "Some people think" bằng "It is sometimes argued that", và diễn đạt "free for everyone" bằng ý ngược lại: "no one should have to pay".',
  },
  {
    id: 'para-12',
    original: 'The factory closed, so many people lost their jobs.',
    strategy: 'Đổi cách nói nguyên nhân và kết quả',
    modelAnswer: 'The closure of the factory led to widespread job losses.',
    keyElements: ['The closure of', 'led to', 'widespread job losses'],
    explanation: 'Đổi cả hai mệnh đề thành cụm danh từ rồi nối bằng "led to": "closed" thành "the closure", "lost their jobs" thành "job losses".',
  },
  {
    id: 'para-13',
    original: 'Young people spend too much time looking at their phones.',
    strategy: 'Đổi chủ ngữ và dùng từ trang trọng hơn',
    modelAnswer: 'The amount of time that young people devote to their phones is excessive.',
    keyElements: ['The amount of time that', 'devote to', 'excessive'],
    explanation: 'Đưa "time" lên làm chủ ngữ, thay "spend on" bằng "devote to" và "too much" bằng "excessive".',
  },
]
