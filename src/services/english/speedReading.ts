import type { SpeedReadingArticle } from './readingLab'

/** Stories written for this app: the people and places are made up. In an explanation, the words in quotes are in the passage. */
export const MORE_SPEED_ARTICLES: SpeedReadingArticle[] = [
  {
    id: 'spd-library',
    title: 'A Library Without Fines',
    madeUp: true,
    passage: `For many years, the public library in Harlow Bay charged a small fine for every day that a book was late. Hanna Reeves, who became head librarian three years ago, wanted to know whether the system really worked. She studied the records and noticed something surprising. Most people who owed money had not brought their books back late on purpose. They had simply stopped visiting the library, because they were embarrassed or could not afford to pay.

Reeves suggested an experiment. For one year, nobody would pay a fine. Readers would receive a friendly message when a book was due, and they could borrow nothing new until it was returned. Some members of the town council were worried. They expected the shelves to be empty within a few months, and they pointed out that fines paid for new children's books.

The result was different from what they feared. Several hundred people returned to the library, and many of them brought back books that had been missing for years. The average delay became slightly longer, but far fewer books were lost completely. The missing income turned out to be small, since collecting the fines had taken up many hours of staff time.

The council has now made the change permanent. Reeves says that the most important improvement cannot be seen in the figures. Parents no longer hesitate when a child asks to borrow five books instead of one.`,
    comprehensionQuiz: [
      {
        question: 'What did Hanna Reeves discover in the records?',
        options: ['Most late readers were children', 'People who owed money had stopped coming', 'The fines were too low to be useful', 'Many books had been recorded twice'],
        correctIndex: 1,
        explanation: 'Đoạn 1: "They had simply stopped visiting the library".',
      },
      {
        question: 'What happened to a reader with a late book during the experiment?',
        options: ['They paid a smaller fine', 'They received a visit from staff', 'They had to replace the book', 'They could not borrow anything else'],
        correctIndex: 3,
        explanation: 'Đoạn 2: "they could borrow nothing new until it was returned".',
      },
      {
        question: 'Why did the library lose little money?',
        options: ['Collecting fines had used a lot of staff time', 'The council increased its support', 'Parents gave money for new books', 'It sold its old books'],
        correctIndex: 0,
        explanation: 'Đoạn 3: "collecting the fines had taken up many hours of staff time".',
      },
    ],
  },
  {
    id: 'spd-repair',
    title: 'The Saturday Repair Table',
    madeUp: true,
    passage: `Every Saturday morning, a long table appears in the hall of a school in Westmill. On one side sit volunteers with screwdrivers, needles and glue. On the other side, people wait with broken lamps, torn jackets and radios that no longer play. Nothing is for sale, and nobody is promised a perfect result.

The idea came from Tomas Lind, a retired engineer who was annoyed when a shop told him that his toaster was not worth mending. He took it apart at home and found that a single loose wire was the only problem. The repair took ten minutes. He began to wonder how many other machines were thrown away for equally small reasons, so he asked the school for a room and invited his neighbours.

There is one rule at the table: the owner must stay and watch. Lind insists on this because he does not want to run a free repair shop. He wants people to understand how their things work. Visitors are often asked to hold a part or turn a screw, and many discover that they are more capable than they thought.

About half of the objects leave the hall in working order. The rest are used for spare parts or taken to be recycled. Lind keeps a notebook in which he writes down what failed and why. He hopes to show it to manufacturers one day, since the same weak parts appear on its pages again and again.`,
    comprehensionQuiz: [
      {
        question: 'What was wrong with the toaster?',
        options: ['A part was missing', 'It had been dropped', 'One wire was loose', 'It was too old to repair'],
        correctIndex: 2,
        explanation: 'Đoạn 2: "a single loose wire was the only problem".',
      },
      {
        question: 'Why must owners stay at the table?',
        options: ['So that they learn how their things work', 'So that they can pay the volunteers', 'Because the hall closes early', 'Because parts are sometimes stolen'],
        correctIndex: 0,
        explanation: 'Đoạn 3: "He wants people to understand how their things work".',
      },
      {
        question: 'What does Lind hope to do with his notebook?',
        options: ['Publish it as a book', 'Use it to train new volunteers', 'Give it to the school', 'Show it to the companies that make the products'],
        correctIndex: 3,
        explanation: 'Đoạn 4: "He hopes to show it to manufacturers one day".',
      },
    ],
  },
  {
    id: 'spd-street',
    title: 'The Street That Closed on Sundays',
    madeUp: true,
    passage: `Marlow Street used to be the quickest way across the town of Fenwick, and drivers used it at all hours. When residents asked for it to be closed to traffic on Sundays, shop owners were the first to object. They believed that customers who could not park outside would simply go somewhere else.

The town decided to test the idea for ten weeks during the summer. Barriers were placed at both ends of the street at eight in the morning and removed at six in the evening. Buses followed a different route, and residents with a disability were given a special pass for their cars.

On the first Sunday, very few people came. The street looked empty, and one newspaper called the plan a mistake. By the fourth week, however, families had begun to arrive with bicycles and folding chairs. A music teacher held lessons on the pavement, and the baker, who had been one of the strongest critics, moved four tables onto the road. He later admitted that Sunday had become his best day of the week.

Not everyone was satisfied. People living in the next street complained that cars had been pushed towards their homes, and measurements showed that they were right. The town has therefore changed the plan. The closure will continue, but the main route for cars now goes around the centre, and the results will be examined again next spring.`,
    comprehensionQuiz: [
      {
        question: 'Why did shop owners object at first?',
        options: ['They did not want to work on Sundays', 'They thought they would lose customers', 'They had not been asked', 'They would have to pay for the barriers'],
        correctIndex: 1,
        explanation: 'Đoạn 1: "customers who could not park outside would simply go somewhere else".',
      },
      {
        question: 'How did the first Sunday go?',
        options: ['Hardly anyone came', 'It was cancelled because of rain', 'The street was too crowded', 'The baker sold all his bread'],
        correctIndex: 0,
        explanation: 'Đoạn 3: "On the first Sunday, very few people came".',
      },
      {
        question: 'What problem did the test cause?',
        options: ['Buses were often late', 'Residents could not leave home', 'More cars used the next street', 'The music was too loud'],
        correctIndex: 2,
        explanation: 'Đoạn 4: "cars had been pushed towards their homes".',
      },
    ],
  },
  {
    id: 'spd-kitchen',
    title: 'Learning to Cook Together',
    madeUp: true,
    passage: `When Priya Nolan moved into a student residence, she noticed that the shared kitchen was almost never used. Twenty students lived on her floor, yet most of them ate instant noodles alone in their rooms. Some said that they had no time to cook. Others quietly admitted that nobody had ever taught them.

Nolan put a sheet of paper on the kitchen door. It invited anyone who was interested to cook one meal together on Wednesday evenings. Each week a different person would choose the dish, and the cost of the ingredients would be shared equally. Only three people came to the first meal, and the rice was burned. They laughed, ordered a pizza and agreed to try again.

After two months, twelve students were taking part. They soon found that cooking for a group was cheaper than buying meals separately, but that was not what they talked about most. Students who had been too shy to speak in class were now explaining family recipes to people from other countries. One of them said that her English had improved more in the kitchen than in the language centre.

The group has a few problems. Washing up is still the least popular job, and choosing dishes that suit everybody takes patience, because some members do not eat meat. Even so, the residence has offered to buy better pans, and students on two other floors have started groups of their own.`,
    comprehensionQuiz: [
      {
        question: 'What happened at the first meal?',
        options: ['Twenty people came', 'Nobody brought any ingredients', 'The kitchen was locked', 'The food was spoiled'],
        correctIndex: 3,
        explanation: 'Đoạn 2: "the rice was burned".',
      },
      {
        question: 'What did one student say about the kitchen?',
        options: ['It was too small for the group', 'It helped her English more than the language centre', 'It was cheaper than the canteen', 'It was the cleanest room on the floor'],
        correctIndex: 1,
        explanation: 'Đoạn 3: "her English had improved more in the kitchen than in the language centre".',
      },
      {
        question: 'Why is it difficult to choose the dishes?',
        options: ['The pans are too old', 'The ingredients are expensive', 'Some members do not eat meat', 'Nobody wants to wash up'],
        correctIndex: 2,
        explanation: 'Đoạn 4: "some members do not eat meat".',
      },
    ],
  },
]
