/**
 * Our own short conversations. In every question the first option is the right one; options are
 * shuffled when a game is dealt. `why` is shown after the answer.
 *
 * easy: the answers are said outright. medium: some need putting two lines together.
 * hard: what people mean is not what they say (hints, polite refusals, sarcasm, hidden feelings).
 */
export type Level = 'easy' | 'medium' | 'hard';

export interface Line {
  /** 0 = first speaker, 1 = second speaker. */
  who: 0 | 1;
  text: string;
}

export interface Question {
  q: string;
  options: string[];
  why: string;
}

export interface Conversation {
  id: string;
  level: Level;
  title: string;
  people: [string, string];
  lines: Line[];
  questions: Question[];
}

const c = (
  id: string,
  level: Level,
  title: string,
  people: [string, string],
  script: string[],
  questions: Question[],
): Conversation => ({
  id,
  level,
  title,
  people,
  // Lines alternate between the two speakers, first speaker first.
  lines: script.map((text, i) => ({ who: (i % 2) as 0 | 1, text })),
  questions,
});

export const CONVERSATIONS: Conversation[] = [
  // ---------- easy ----------
  c('cafe', 'easy', 'At the café', ['Nora', 'Sam'], [
    'Hi Sam! What are you getting?',
    'A large tea with milk, I think. And you?',
    'Just a small black coffee. I already had breakfast.',
    'Should we grab that table by the window?',
    'Sure, I’ll carry the drinks.',
  ], [
    { q: 'What does Sam order?', options: ['A large tea with milk', 'A small black coffee', 'A large coffee with milk', 'Breakfast'], why: 'Sam says “A large tea with milk, I think.”' },
    { q: 'Why does Nora only get a small coffee?', options: ['She already had breakfast', 'She is in a hurry', 'She doesn’t like tea', 'The café is out of large cups'], why: 'Nora: “I already had breakfast.”' },
    { q: 'Where will they sit?', options: ['At a table by the window', 'At the counter', 'Outside', 'They take the drinks away'], why: 'Sam suggests the table by the window and Nora agrees.' },
  ]),
  c('bus', 'easy', 'At the bus stop', ['Leo', 'Ana'], [
    'Excuse me, does the number 12 stop here?',
    'Yes, it does. It comes every twenty minutes.',
    'Do you know when the next one is?',
    'The last one left at ten past nine, so about half past.',
    'Great, thanks. I’m going to the train station.',
    'Then you want to get off at the fourth stop.',
  ], [
    { q: 'How often does the number 12 come?', options: ['Every twenty minutes', 'Every ten minutes', 'Every half hour', 'Once an hour'], why: 'Ana: “It comes every twenty minutes.”' },
    { q: 'When is the next bus?', options: ['About half past nine', 'Ten past nine', 'Ten o’clock', 'Twenty past nine'], why: 'The last one left at 9:10 and they come every 20 minutes, so about 9:30.' },
    { q: 'Where is Leo going?', options: ['The train station', 'The airport', 'The fourth street', 'Home'], why: 'Leo: “I’m going to the train station.”' },
  ]),
  c('keys', 'easy', 'Lost keys', ['Ella', 'Tom'], [
    'Tom, have you seen my keys? I can’t find them anywhere.',
    'Did you check your coat pocket?',
    'Yes, they’re not there. Or in my bag.',
    'You had them when you came in. You opened the front door.',
    'Oh! I put the shopping on the kitchen table… here they are, under the bread.',
  ], [
    { q: 'Where were the keys?', options: ['Under the bread on the kitchen table', 'In Ella’s coat pocket', 'In Ella’s bag', 'In the front door'], why: 'Ella finds them “under the bread” on the kitchen table.' },
    { q: 'How does Tom know Ella had the keys when she came in?', options: ['She opened the front door', 'He saw them in her hand', 'He heard them jingle', 'She told him'], why: 'Tom: “You opened the front door.”' },
    { q: 'Which places had Ella already checked?', options: ['Her coat pocket and her bag', 'The kitchen table', 'The front door', 'Tom’s pockets'], why: 'She says they are not in her coat pocket or in her bag.' },
  ]),
  c('picnic', 'easy', 'Weekend plans', ['Max', 'Ivy'], [
    'Are you free on Saturday?',
    'In the morning I have a swimming lesson, but I’m free after lunch.',
    'Let’s have a picnic in the park at two, then.',
    'Good idea. I’ll bring sandwiches and some fruit.',
    'And I’ll bring a blanket and something to drink.',
  ], [
    { q: 'What does Ivy do on Saturday morning?', options: ['A swimming lesson', 'A picnic', 'Shopping', 'Nothing, she is free'], why: 'Ivy has a swimming lesson in the morning.' },
    { q: 'What time is the picnic?', options: ['Two o’clock', 'Before lunch', 'Noon', 'In the morning'], why: 'Max: “Let’s have a picnic in the park at two.”' },
    { q: 'What will Max bring?', options: ['A blanket and drinks', 'Sandwiches and fruit', 'Only drinks', 'Swimming things'], why: 'Ivy brings sandwiches and fruit; Max brings a blanket and something to drink.' },
  ]),
  c('library', 'easy', 'At the library', ['Ruth', 'Omar'], [
    'Hello, I’d like to return this book, please.',
    'Thank you. Oh, it was due last Friday, so it’s three days late.',
    'Sorry, I forgot. Is there a fine?',
    'Yes, fifty cents a day, so one fifty.',
    'Here you go. Can I borrow the next book in the series?',
    'It’s out right now, but I can put it on hold for you.',
  ], [
    { q: 'How late is the book?', options: ['Three days', 'One day', 'A week', 'It isn’t late'], why: 'Omar: “It’s three days late.”' },
    { q: 'How much does Ruth pay?', options: ['One fifty', 'Fifty cents', 'Three dollars', 'Nothing'], why: '50 cents a day for three days is 1.50.' },
    { q: 'Why can’t Ruth take the next book today?', options: ['Someone else has borrowed it', 'She owes a fine', 'The library is closing', 'It hasn’t been published yet'], why: '“It’s out right now”: someone else has it.' },
  ]),
  c('gift', 'easy', 'A present', ['Zoe', 'Ben'], [
    'It’s my sister’s birthday next week. What should I get her?',
    'What does she like?',
    'She loves cooking and she just moved into a new flat.',
    'How about a nice cookbook? Or some good kitchen knives?',
    'She has lots of cookbooks. The knives are a great idea.',
  ], [
    { q: 'Whose birthday is it?', options: ['Zoe’s sister’s', 'Zoe’s', 'Ben’s', 'Ben’s sister’s'], why: 'Zoe: “It’s my sister’s birthday next week.”' },
    { q: 'What will Zoe probably buy?', options: ['Kitchen knives', 'A cookbook', 'A new flat', 'Nothing yet'], why: 'She says the knives are a great idea.' },
    { q: 'Why not a cookbook?', options: ['Her sister already has lots', 'Her sister doesn’t cook', 'It is too expensive', 'Ben doesn’t like the idea'], why: 'Zoe: “She has lots of cookbooks.”' },
  ]),
  c('dinner', 'easy', 'What’s for dinner?', ['Kim', 'Dan'], [
    'What do you want for dinner tonight?',
    'I had pizza for lunch, so not pizza.',
    'There’s some vegetable soup in the fridge.',
    'Soup sounds good. Do we have any bread?',
    'No, but I can get some on my way home.',
  ], [
    { q: 'What did Dan have for lunch?', options: ['Pizza', 'Soup', 'Bread', 'Nothing'], why: 'Dan: “I had pizza for lunch.”' },
    { q: 'What will they have for dinner?', options: ['Vegetable soup', 'Pizza', 'Sandwiches', 'They don’t decide'], why: 'Dan says soup sounds good.' },
    { q: 'Who will buy the bread?', options: ['Kim, on the way home', 'Dan, after lunch', 'Nobody: they have some', 'Both of them together'], why: 'Kim: “I can get some on my way home.”' },
  ]),
  c('dog', 'easy', 'Walking the dog', ['Lily', 'Jon'], [
    'Can you walk the dog this evening? I have a late meeting.',
    'Sure. What time does he usually go out?',
    'Around six. And don’t forget the bags.',
    'Okay. Is the long walk to the river fine?',
    'Yes, he loves the river. Just keep him on the lead near the road.',
  ], [
    { q: 'Why can’t Lily walk the dog?', options: ['She has a late meeting', 'She is ill', 'It is raining', 'The dog is tired'], why: 'Lily: “I have a late meeting.”' },
    { q: 'When does the dog usually go out?', options: ['Around six', 'In the morning', 'Around eight', 'After the meeting'], why: 'Lily: “Around six.”' },
    { q: 'Where must the dog stay on the lead?', options: ['Near the road', 'By the river', 'In the park', 'Everywhere'], why: '“Keep him on the lead near the road.”' },
  ]),

  // ---------- medium ----------
  c('meeting', 'medium', 'Moving a meeting', ['Grace', 'Pete'], [
    'Pete, about our meeting on Thursday at ten…',
    'Yes? Is there a problem?',
    'My train back from the conference gets in at eleven. Could we do the afternoon instead?',
    'I’m at the dentist at two, but I’m free from three.',
    'Three is perfect. Same room?',
    'Room 4 is booked in the afternoon. Let’s use the small one next to the kitchen.',
  ], [
    { q: 'When is the meeting now?', options: ['Thursday at three', 'Thursday at ten', 'Thursday at two', 'Thursday at eleven'], why: 'Pete is free from three and Grace says three is perfect.' },
    { q: 'Why did Grace want to move the meeting?', options: ['She is travelling back from a conference', 'She has a dentist appointment', 'Room 4 was booked', 'Pete asked her to'], why: 'Her train back from the conference arrives at eleven, after the 10:00 start.' },
    { q: 'Where will they meet?', options: ['In the small room next to the kitchen', 'In Room 4', 'At the conference', 'At the dentist'], why: 'Room 4 is booked, so Pete suggests the small room by the kitchen.' },
  ]),
  c('car', 'medium', 'Borrowing the car', ['Ivan', 'Mara'], [
    'Mara, could I borrow your car on Sunday? I’m helping my brother move.',
    'Hmm. It’s a small car, you know. Will his things even fit?',
    'It’s mostly boxes. The furniture is going in a van.',
    'Okay, then. But the tank is nearly empty, so you’ll need to fill it up.',
    'Of course. I’ll bring it back by six.',
    'Make it five, please. I’m driving to my parents’ that evening.',
  ], [
    { q: 'What will Ivan use the car for?', options: ['Carrying boxes for his brother’s move', 'Carrying furniture', 'Driving to his parents’', 'Going to work'], why: 'The boxes go in the car; the furniture goes in a van.' },
    { q: 'What does Mara ask Ivan to do?', options: ['Fill the tank and return it by five', 'Return it by six', 'Rent a van', 'Wash the car'], why: 'She says the tank is nearly empty, then asks for the car back by five instead of six.' },
    { q: 'How does Mara feel at first?', options: ['A little unsure', 'Excited', 'Angry', 'She doesn’t care'], why: 'Her “Hmm” and the worry about whether things will fit show she is a little unsure before she agrees.' },
  ]),
  c('moving', 'medium', 'Help needed', ['Jade', 'Rob'], [
    'Rob, I’m moving flats on Saturday. Any chance you could help?',
    'Saturday… I promised to take my nephew to football in the morning.',
    'That’s fine, we’re starting at noon anyway.',
    'Oh, then I can come after. Around one?',
    'Perfect. There’s pizza for everyone who helps.',
    'Ha, then I’ll be there at half twelve.',
  ], [
    { q: 'What is Rob doing on Saturday morning?', options: ['Taking his nephew to football', 'Moving flats', 'Eating pizza', 'Working'], why: 'Rob promised to take his nephew to football in the morning.' },
    { q: 'Why does Rob decide to come earlier, at half twelve?', options: ['He is joking that he wants the pizza', 'Football is cancelled', 'Jade asks him to', 'He has to leave early'], why: 'He moves his time forward right after hearing about the pizza: a light joke.' },
    { q: 'When do they start moving?', options: ['At noon', 'In the morning', 'At one', 'At half past twelve'], why: 'Jade: “we’re starting at noon anyway.”' },
  ]),
  c('restaurant', 'medium', 'The new restaurant', ['Alma', 'Nick'], [
    'Did you go to that new Thai place last night?',
    'I did. The service was very friendly.',
    'And the food?',
    'The rice was nice. The curry was… very spicy. And it took an hour to arrive.',
    'So would you go back?',
    'Maybe for a drink. There are a lot of other places in town.',
  ], [
    { q: 'What did Nick think of the restaurant overall?', options: ['He didn’t like it much', 'He loved it', 'He thought it was too expensive', 'He hasn’t been yet'], why: 'He praises only small things, complains about the curry and the wait, and would rather go elsewhere.' },
    { q: 'What did Nick like?', options: ['The friendly service and the rice', 'The curry', 'How fast the food came', 'The prices'], why: 'He says the service was very friendly and the rice was nice.' },
    { q: 'What went wrong?', options: ['The food took an hour', 'They lost his booking', 'The restaurant was closed', 'The rice was cold'], why: 'Nick: “it took an hour to arrive.”' },
  ]),
  c('interview', 'medium', 'After the interview', ['Hana', 'Paul'], [
    'How did the interview go?',
    'Better than I expected. They asked a lot about my last project.',
    'That’s good, you know that one really well.',
    'Exactly. The only hard part was a maths test at the end. I ran out of time.',
    'When will they let you know?',
    'By Friday. They have two more people to see.',
  ], [
    { q: 'What was the hardest part for Paul?', options: ['The maths test at the end', 'Questions about his last project', 'Getting there on time', 'Meeting the other candidates'], why: 'Paul: “The only hard part was a maths test at the end. I ran out of time.”' },
    { q: 'Why was the project question good news?', options: ['Paul knows that project well', 'It was an easy question', 'They loved his answer', 'It was the last question'], why: 'Hana: “you know that one really well.”' },
    { q: 'Why won’t Paul hear back until Friday?', options: ['They still have two more people to interview', 'The manager is away', 'They need to check his maths test', 'Friday is payday'], why: 'Paul: “They have two more people to see.”' },
  ]),
  c('trip', 'medium', 'Planning a trip', ['Ola', 'Finn'], [
    'Should we drive to the coast or take the train?',
    'The train takes three hours, driving is about two and a half.',
    'But we’d have to pay for parking at the hotel, twenty a night.',
    'For three nights that’s sixty. The train tickets are forty each.',
    'Hmm, so the train costs more for two of us. But I could read on the train.',
    'And I wouldn’t have to drive. Fine, let’s splurge on the train.',
  ], [
    { q: 'How will they travel?', options: ['By train', 'By car', 'They haven’t decided', 'By bus'], why: 'Finn: “Fine, let’s splurge on the train.”' },
    { q: 'Why does the train cost more?', options: ['Two tickets are 80, parking is only 60', 'It takes longer', 'The tickets are 60 each', 'Parking is free'], why: 'Two tickets at 40 each make 80, against 60 for three nights of parking.' },
    { q: 'Why do they choose the train anyway?', options: ['It is more relaxing: reading, and no driving', 'It is faster', 'It is cheaper', 'The car is broken'], why: 'Ola could read and Finn wouldn’t have to drive.' },
  ]),
  c('neighbour', 'medium', 'Next door', ['Rosa', 'Ken'], [
    'Did you hear the music from next door last night?',
    'Until two in the morning! I have to be up at six.',
    'Should we say something?',
    'Let’s wait. It’s the first time since they moved in.',
    'True. And they did say hello nicely on Monday.',
    'If it happens again this weekend, we’ll knock and ask politely.',
  ], [
    { q: 'Why is Ken annoyed?', options: ['He has to get up early and the music was late', 'The neighbours were rude', 'The music was bad', 'Rosa woke him up'], why: 'The music went until two and he has to be up at six.' },
    { q: 'What do they decide?', options: ['To wait, and ask politely if it happens again', 'To complain right away', 'To call the landlord', 'To play loud music back'], why: 'Ken: “Let’s wait… If it happens again this weekend, we’ll knock and ask politely.”' },
    { q: 'Why are they willing to wait?', options: ['It is the first time, and the neighbours seem nice', 'They are scared of the neighbours', 'They liked the music', 'The neighbours are moving out'], why: 'It’s the first time since they moved in, and they said hello nicely.' },
  ]),
  c('project', 'medium', 'The group project', ['Tara', 'Eli'], [
    'Have you finished your part of the slides?',
    'Mine are done. I sent them to you yesterday.',
    'Jake still hasn’t sent me his part. It’s due tomorrow.',
    'Again? He did the same thing last month.',
    'Maybe we should just write his slides ourselves.',
    'Let’s message him first. If he doesn’t answer by tonight, we’ll split them.',
  ], [
    { q: 'Who hasn’t finished their part?', options: ['Jake', 'Eli', 'Tara', 'Nobody'], why: 'Tara: “Jake still hasn’t sent me his part.”' },
    { q: 'What does “Again?” tell us?', options: ['Jake has been late before', 'Eli forgot what Tara said', 'Jake sent the slides twice', 'The deadline moved again'], why: 'Eli adds “He did the same thing last month.”' },
    { q: 'What is the plan?', options: ['Message Jake, and split his slides if he doesn’t answer tonight', 'Tell the teacher', 'Write his slides right away', 'Ask for more time'], why: 'Eli suggests messaging first, then splitting the work if there is no answer.' },
  ]),

  // ---------- hard ----------
  c('rain', 'hard', 'Picnic weather', ['Ava', 'Hugo'], [
    'Well, look at that rain. Perfect day for a picnic.',
    'I did tell you to check the forecast.',
    'Yes, thank you, that’s very helpful now.',
    'Come on, we can eat the sandwiches on the living room floor.',
    'An indoor picnic… fine. But you’re cleaning up the crumbs.',
  ], [
    { q: 'What does Ava really mean by “Perfect day for a picnic”?', options: ['The weather has ruined the picnic', 'She is happy to go anyway', 'She likes the rain', 'She wants to go tomorrow'], why: 'It is sarcasm: rain is the opposite of picnic weather.' },
    { q: 'How does Ava feel when Hugo says he told her to check the forecast?', options: ['Annoyed', 'Grateful', 'Confused', 'Relieved'], why: '“Thank you, that’s very helpful now” is sarcastic: his advice is useless after the fact.' },
    { q: 'What do they end up doing?', options: ['Having the picnic indoors', 'Going out in the rain', 'Cancelling and eating nothing', 'Going to a café'], why: 'Hugo suggests the living room floor and Ava agrees, with a condition.' },
  ]),
  c('party', 'hard', 'The invitation', ['Mei', 'Carl'], [
    'We’re having a few people over on Friday. Would you like to come?',
    'Oh, that’s so kind. Friday is… a bit tricky this week.',
    'No problem, how about Saturday then? We could do lunch.',
    'Saturday I sort of promised to help my aunt with… things.',
    'Ah, okay. Well, another time maybe.',
    'Yes! Definitely, another time. Thanks for asking.',
  ], [
    { q: 'What is Carl most likely doing?', options: ['Politely saying no without giving a clear reason', 'Asking for a better day', 'Accepting the invitation', 'Inviting Mei to his place'], why: 'Vague excuses (“a bit tricky”, “things”) for every day suggest he does not want to come.' },
    { q: 'What does Mei understand by the end?', options: ['That Carl is not keen to come', 'That Carl will come on Saturday', 'That Carl is very busy with his aunt', 'That Carl wants to come on Friday'], why: '“Well, another time maybe” shows she gives up asking: she has read his hints.' },
    { q: 'Why does Carl say “Thanks for asking”?', options: ['To stay friendly while saying no', 'Because he is going', 'To ask for another invitation right away', 'Because he is angry'], why: 'It softens the refusal and keeps things friendly.' },
  ]),
  c('cold', 'hard', 'A chilly room', ['Ines', 'Raj'], [
    'Is it just me, or is it cold in here?',
    'I’m fine. I just got back from a run.',
    'Lucky you. I’ve been sitting here for two hours with my coat on.',
    'Oh… sorry, the window. I opened it when I came in.',
    'I wasn’t going to say anything.',
  ], [
    { q: 'What does Ines really want?', options: ['The window closed', 'To go for a run', 'To know how Raj feels', 'A new coat'], why: 'Her question is a hint: she wants Raj to close the window.' },
    { q: 'Why doesn’t Raj feel cold?', options: ['He just got back from a run', 'He is wearing a coat', 'The window is closed', 'He sat by the heater'], why: 'Raj: “I just got back from a run.”' },
    { q: 'How should “I wasn’t going to say anything” be understood?', options: ['As a joke: she hinted at it all along', 'She really said nothing', 'She is angry and leaving', 'She wants the window open'], why: 'She had clearly been hinting, so the line is playful.' },
  ]),
  c('dishes', 'hard', 'The kitchen', ['Lena', 'Joe'], [
    'Wow, the dishes have been in the sink for three days. They must be really comfortable there.',
    'I was going to do them tonight.',
    'Tonight. Like last night, and the night before?',
    'Okay, okay. I’ll do them right now.',
    'Thank you. I’ll dry.',
  ], [
    { q: 'What does Lena mean by “They must be really comfortable there”?', options: ['Joe should have washed them by now', 'The sink is a good place for dishes', 'She likes the kitchen', 'The dishes are clean'], why: 'A sarcastic complaint: the dishes have been left far too long.' },
    { q: 'Why does Lena say “Like last night, and the night before?”', options: ['Joe has promised this before and not done it', 'She wants to know which night', 'She did them last night', 'She thinks tonight is too early'], why: 'She points out that “tonight” has been his answer for days.' },
    { q: 'How does it end?', options: ['Joe washes now and Lena helps by drying', 'Joe refuses', 'Lena does them alone', 'They leave them for tomorrow'], why: 'Joe gives in, and Lena offers to dry.' },
  ]),
  c('talk', 'hard', 'Feedback', ['Nina', 'Oscar'], [
    'So, what did you think of my talk?',
    'You clearly put a lot of work into the slides.',
    'Thanks. And the talk itself?',
    'It was… thorough. Very thorough. Maybe next time, a few fewer numbers?',
    'Too long?',
    'Let’s say a few people checked their phones near the end.',
  ], [
    { q: 'What does Oscar think of the talk?', options: ['It was too long and had too many details', 'It was perfect', 'The slides were bad', 'It was too short'], why: '“Thorough”, “fewer numbers” and phones at the end all hint that it was too long.' },
    { q: 'Why does Oscar talk about the slides first?', options: ['To start with something nice before the criticism', 'Because the slides were the best part of the talk', 'Because he didn’t listen', 'Because Nina asked about the slides'], why: 'Starting with praise softens the criticism that follows.' },
    { q: 'What does “a few people checked their phones” suggest?', options: ['The audience got bored', 'There was an emergency', 'People were taking notes', 'People were recording the talk'], why: 'He is gently saying people lost interest.' },
  ]),
  c('surprise', 'hard', 'Almost a secret', ['Kai', 'Tess'], [
    'Are you doing anything on Saturday night?',
    'No plans. Why?',
    'No reason! Just… keep it free. And wear something nice.',
    'Kai, is this about my birthday?',
    'What? No. Birthday? When is that again?',
    'It’s on Saturday, and you know it is.',
  ], [
    { q: 'What is Kai most likely planning?', options: ['A surprise for Tess’s birthday', 'Nothing special', 'His own party', 'A trip for himself'], why: 'He tells her to keep Saturday free and dress up, then acts oddly about her birthday.' },
    { q: 'Why does Kai say “When is that again?”', options: ['He is pretending not to know, to keep the secret', 'He really forgot', 'He wants to write it down', 'He thinks it is on Sunday'], why: 'He is acting innocent to hide the surprise.' },
    { q: 'What does Tess’s last line show?', options: ['She has guessed what is going on', 'She is upset he forgot', 'She has plans on Saturday', 'She doesn’t want a party'], why: '“and you know it is” shows she sees through his act.' },
  ]),
  c('sweater', 'hard', 'The present', ['Ruby', 'Ali'], [
    'Do you like the sweater? I knitted it myself!',
    'Wow. It’s very… bright. I’ve never seen that shade of orange before.',
    'I know! And look, the sleeves are extra long so it’ll last for years.',
    'That’s… really thoughtful. I’ll keep it for special occasions.',
    'You could wear it to work tomorrow!',
    'Oh, we have a strict dress code. Such a shame.',
  ], [
    { q: 'What does Ali really think of the sweater?', options: ['He doesn’t like it but doesn’t want to say so', 'He loves it', 'He thinks it is too small', 'He wants one in another colour'], why: 'The pauses, “very… bright” and keeping it for “special occasions” hide that he dislikes it.' },
    { q: 'Why does Ali mention the dress code?', options: ['As an excuse not to wear it', 'Because his work does not allow sweaters at all', 'To ask Ruby for advice', 'Because he wants to wear it'], why: 'It gives him a polite way out of wearing it tomorrow.' },
    { q: 'How does Ruby feel about her gift?', options: ['Proud and excited', 'Embarrassed', 'Worried Ali won’t like it', 'Bored'], why: 'She points out its features happily and wants him to wear it soon.' },
  ]),
  c('promotion', 'hard', 'Good news', ['Sara', 'Dev'], [
    'Guess what? I got the team lead job!',
    'Oh. Wow. Congratulations. I didn’t know you’d applied.',
    'I didn’t tell many people. Did you apply too?',
    'Me? I… sent something in. It doesn’t matter.',
    'Dev, I’m sorry. I had no idea.',
    'Really, it’s fine. You’ll be great. Drinks on you, though.',
  ], [
    { q: 'How does Dev feel when he hears the news?', options: ['Disappointed, because he wanted the job too', 'Thrilled for himself', 'Not interested', 'Angry at the manager'], why: 'His short “Oh. Wow.” and the admission that he applied show disappointment.' },
    { q: 'What does “It doesn’t matter” really mean here?', options: ['It does matter to him, but he doesn’t want to make it awkward', 'He never wanted the job', 'He forgot that he applied', 'He has a better offer'], why: 'He plays it down to protect the moment, though he clearly cares.' },
    { q: 'Why does Dev say “Drinks on you, though”?', options: ['To lighten the mood and show he is okay with her', 'Because he wants to celebrate his own job', 'Because he is thirsty', 'To complain about her pay rise'], why: 'A friendly joke to move past the awkward moment.' },
  ]),
];

export const LEVELS: Level[] = ['easy', 'medium', 'hard'];

export function conversationsFor(level: Level | 'mixed'): Conversation[] {
  return level === 'mixed' ? CONVERSATIONS : CONVERSATIONS.filter((c) => c.level === level);
}
