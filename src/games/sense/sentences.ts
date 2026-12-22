/**
 * Our own sentences, by length: short (3–5 words), medium (6–8) and long (9–12).
 * Anyone should agree on the answer: no trivia, no opinions, no figures of speech. Many come in
 * pairs that differ by a word or two, so the wording alone does not give the answer away.
 * It lives inside the game's lazily loaded chunk, so it is only downloaded when the game is played.
 */
type Level = 'short' | 'medium' | 'long';

const lines = (text: string): readonly string[] =>
  text
    .trim()
    .split('\n')
    .map((l) => l.trim());

export const SENSE: Record<Level, readonly string[]> = {
  short: lines(`
    Fish live in water.
    Ice is cold.
    Birds have wings.
    Fire is hot.
    Dogs can bark.
    Knives can cut.
    Grass is often green.
    Babies can cry.
    Snow is white.
    Cars have wheels.
    Books have pages.
    Bees can fly.
    Soup can be hot.
    People wear shoes.
    Rain makes things wet.
    Most cats have tails.
    The sun is bright.
    Stones are hard.
    Lemons taste sour.
    Sugar tastes sweet.
    Cows eat grass.
    Trees have roots.
    Clocks show the time.
    Pillows are soft.
    Horses can run.
    Rabbits have long ears.
    Chairs can break.
    Milk can be poured.
    Ships sail on water.
    Keys open locks.
    Glass can break.
    Children like to play.
    Spoons can hold soup.
    Planes fly through the air.
    An elephant is heavy.
    Feathers are light.
    Boots go on feet.
    Hats go on heads.
    Some apples are red.
    Midnight is darker than noon.
    Frogs can jump.
    Socks can have holes.
    Doors can be opened.
    Bread can be sliced.
    A lion is an animal.
    Carrots can be eaten.
    Wet towels can dry.
    Candles can burn.
    Mice are smaller than houses.
    Mountains are tall.
    Teeth can bite.
    Umbrellas keep you dry.
    Scissors cut paper.
    Balls can roll.
    Bicycles have two wheels.
    Beds are for sleeping.
    Windows can be cleaned.
    Ducks can swim.
    Paint can be blue.
    A whisper is quiet.
  `),
  medium: lines(`
    Ice is colder than a bowl of soup.
    You can carry water in a bucket.
    A mouse is smaller than a horse.
    Most people sleep when they are tired.
    Wet clothes dry faster in the sun.
    You can open a door with a key.
    A car is faster than a snail.
    People use umbrellas when it is raining.
    A baby is younger than its mother.
    You can write a letter with a pen.
    A glass may break if you drop it.
    Birds build nests to lay their eggs.
    The kitchen is a place for cooking.
    You can hear music with your ears.
    An hour is longer than a minute.
    Many people drink coffee in the morning.
    A heavy box is hard to lift.
    Cars should stop at a red light.
    A dog can chase a ball.
    Children often go to school by bus.
    You can see better with a light on.
    A river is wider than a pencil.
    Gloves keep your hands warm in winter.
    Some people are afraid of big spiders.
    A hungry person may want some food.
    Bread is often baked in an oven.
    A feather weighs less than a brick.
    You can cut paper with sharp scissors.
    Fresh snow feels cold to the touch.
    A sleeping cat is usually very quiet.
    Some flowers smell nice in the spring.
    You wash your hands with soap.
    A tall ladder helps you reach high shelves.
    Two people can share one large pizza.
    Farmers grow food in their fields.
    A long walk can make you tired.
    A whale is heavier than a goldfish.
    You put a stamp on a letter.
    Old bridges sometimes need to be repaired.
    The doctor may ask how you feel.
    A candle gives light in a dark room.
    Boats can carry people across a lake.
    You can boil water in a pot.
    A library has many books to read.
    Strong wind can blow your hat off.
    People often clap after a good concert.
    A warm blanket is nice on cold nights.
    You can sit on a wooden chair.
    A shout is louder than a whisper.
    Butter melts in a hot pan.
  `),
  long: lines(`
    If you leave ice cream in the sun, it will melt.
    People often put on a coat before they go outside in winter.
    You can borrow books from a library and return them later.
    A person who has not slept all night is usually tired.
    When the phone rings, someone may be trying to talk to you.
    It takes longer to cross an ocean than to cross a room.
    Before you cross a busy street, you should look both ways.
    A cup of hot tea will cool down if you wait.
    Plants may die if nobody waters them for a very long time.
    You should let the paint dry before you touch the wall.
    Many people brush their teeth before they go to bed.
    A bag full of stones is heavier than the same bag empty.
    Without an umbrella on a rainy day, you may get wet.
    The students became quiet when the teacher started to speak.
    You need to buy a ticket before you board most trains.
    A dog that hears a strange noise at night may start barking.
    He put the milk back in the fridge to keep it cold.
    She turned on the lamp because the room was too dark.
    We waited under a roof until the heavy rain had stopped.
    The cook added some salt because the soup had little taste.
    After running up ten flights of stairs, he was out of breath.
    The baby fell asleep while her father was singing softly.
    They opened the windows because it was too hot in the room.
    She wore sunglasses because the light on the beach was very bright.
    The boy climbed the tree to get his kite back.
    He set an alarm so that he would wake up on time.
    The shop was closed, so we came back the next morning.
    My shoes were muddy after I walked through the wet field.
    She wrote down the address so that she would not forget it.
    The bus was full, so some passengers had to stand.
    A small child may need help to reach the top shelf.
    He cleaned his glasses because he could not see clearly.
    The cat hid under the bed when the thunder began.
    We packed sandwiches and fruit for our picnic in the park.
    The plate broke into pieces when it fell on the floor.
    She saved money for months to buy a new bicycle.
    The candle went out when the wind blew the door open.
    He took off his wet socks and hung them up to dry.
    The farmer closed the gate so the sheep would not escape.
    They lit a fire because the old house was very cold.
  `),
};

export const NONSENSE: Record<Level, readonly string[]> = {
  short: lines(`
    Fish ride bicycles.
    Ice is hot.
    Cows have wings.
    Fire is cold.
    Chairs can bark.
    Pillows can cut.
    Grass is made of glass.
    Spoons can cry.
    Snow is black.
    Cars have feathers.
    Books have elbows.
    Stones can sing.
    Soup can read.
    Trees wear shoes.
    Rain makes things dry.
    Most tables have tails.
    The sun is dark.
    Stones are soft.
    Lemons drive trucks.
    Salt tastes sweet.
    Cows eat cars.
    Clouds have roots.
    Clocks eat breakfast.
    Hammers are soft.
    Bridges can sneeze.
    Spoons have long ears.
    Water can be folded.
    Milk can be sharp.
    Ships sail on toast.
    Keys open bananas.
    Soup can climb stairs.
    Shoes like to sing.
    Forks can write letters.
    Planes swim through soup.
    An elephant is tiny.
    Bricks are fluffy.
    Boots go on ears.
    Hats go on knees.
    Some apples are angry.
    Noon is darker than midnight.
    Carpets can jump.
    Socks can have babies.
    Doors can be thirsty.
    Bread can be married.
    A lion is a vegetable.
    Carrots can be lonely.
    Dry towels are wet.
    Candles can whistle.
    Mice are bigger than houses.
    Mountains are tiny.
    Curtains can bite.
    Umbrellas cook your dinner.
    Scissors cut sunlight.
    Balls can spell.
    Bicycles have two noses.
    Ovens are for sleeping.
    Windows can be hungry.
    Ducks can knit.
    Paint can be jealous.
    A whisper is deafening.
  `),
  medium: lines(`
    Boiling soup is colder than ice.
    You can carry water in a sunbeam.
    A horse is smaller than a mouse.
    Most people sleep while they are swimming.
    Wet clothes dry faster under the sea.
    You can open a door with a cloud.
    A snail is faster than a car.
    People use umbrellas to cook their dinner.
    A mother is younger than her baby.
    You can write a letter with a raindrop.
    A pillow may shatter if you drop it.
    Birds build nests to park their cars.
    The kitchen is a kind of fish.
    You can hear music with your elbows.
    A minute is longer than an hour.
    Many people drink gravel in the morning.
    A heavy box is easy to swallow.
    Cars should dance with a red light.
    A ball can chase a thought.
    Children often go to school by spoon.
    You can see better with your eyes shut.
    A pencil is wider than a river.
    Gloves keep the moon warm in winter.
    Some chairs are afraid of big spiders.
    A hungry table may want some food.
    Bread is often baked in a swimming pool.
    A brick weighs less than a feather.
    You can cut paper with warm milk.
    Fresh snow feels hot to the touch.
    A sleeping cat is usually driving a bus.
    Some flowers play football in the spring.
    You wash your hands with bread.
    A tall ladder helps you reach last Tuesday.
    Two shoes can share one large secret.
    Farmers grow trains in their fields.
    A long walk can make you invisible.
    A goldfish is heavier than a whale.
    You put a stamp on a thunderstorm.
    Old bridges sometimes need to be tickled.
    The doctor may ask how your spoon feels.
    A candle gives advice in a dark room.
    Boats can carry people across a teacup.
    You can boil water in a paper dream.
    A library has many lions to read.
    Strong wind can blow your name off.
    People often melt after a good concert.
    A warm blanket is rude on cold nights.
    You can sit on a wooden melody.
    A whisper is louder than a shout.
    Butter plays chess in a hot pan.
  `),
  long: lines(`
    If you leave ice cream in the sun, it will freeze.
    People often put on a coat before they go inside a banana.
    You can borrow clouds from a library and return them later.
    A person who has not slept all night is usually a teapot.
    When the soup rings, you should answer it with a polite hello.
    It takes longer to cross a room than to cross an ocean.
    Before you cross a busy street, you should close both eyes.
    A cup of hot tea will start to bark if you wait.
    Plants may resign if nobody pays them for a very long time.
    You should let the paint dry before you drink the wall.
    Many people brush their teeth with a ladder before bed.
    An empty bag is heavier than the same bag full of stones.
    Without an umbrella on a rainy day, you may turn into cheese.
    The students became purple squares when the teacher started to speak.
    You need to marry a ticket before you board most trains.
    A dog that hears a strange noise at night may start knitting.
    He put the milk back in the oven to keep it cold.
    She turned off the lamp because the room was too dark.
    We waited under a puddle until the heavy rain had stopped.
    The cook added some bicycles because the soup had little taste.
    After running up ten flights of stairs, he became a staircase.
    The baby fell asleep while her father was juggling ten elephants.
    They lit a fire because it was too hot in the room.
    She wore sunglasses because the soup was speaking far too loudly.
    The boy climbed the tree to get his ocean back.
    He set an alarm so the mountain would wake up on time.
    The shop was closed, so we folded it into my pocket.
    My shoes were perfectly dry after I walked through the deep river.
    She wrote down the address so that she would forget it.
    The bus was full, so some passengers had to evaporate.
    A small spoon may need help to finish its homework.
    He painted his glasses black so that he could see clearly.
    The cat hid under the thunder when the bed began.
    We packed sandwiches and fruit for our picnic inside a grape.
    The plate said sorry to the floor when it fell on it.
    She saved money for months to buy a used Wednesday.
    The candle went shopping when the wind blew the door open.
    He took off his wet socks and fed them to the piano.
    The farmer closed the gate so the sheep would finish their exams.
    They filled the house with snow because it was too cold inside.
  `),
};
