import { formats } from "./game.mjs";
import { isPartyFormat, shuffle } from "./party.mjs";
import { boardCategory, samples } from "./samples.mjs";

const topics = [
  "Everyday things with surprising backstories",
  "A virtual trip around the world",
  "Animals with surprising talents",
  "Food, travel, and pop culture",
  "Memorable toys and playground games",
  "Summer holidays and road trips",
  "Space, science, and inventions",
  "Animated movies and the characters in them",
  "Famous firsts and record breakers",
  "Things that are older than you think",
  "Kitchen science and where foods come from",
  "Music across the decades",
  "Flags, capitals, and borders",
  "Sports, games, and their odd rules",
  "Myths, legends, and folklore",
  "The human body and how it works",
];

const extraCategories = [
  boardCategory("Around the World", [
    ["In which country would you find the Eiffel Tower?", "France"],
    ["Which country is home to the Great Barrier Reef?", "Australia"],
    ["Which river flows through Budapest?", "The Danube"],
    ["What empire made Cusco its capital?", "The Inca Empire"],
    ["Which is the only country that lies in all four hemispheres?", "Kiribati"],
  ]),
  boardCategory("Animal Kingdom", [
    ["What is a young frog called before it grows legs?", "A tadpole"],
    ["Which flightless bird is the largest living bird?", "The ostrich"],
    ["What is the only group of mammals capable of sustained powered flight?", "Bats"],
    ["What type of animal is an axolotl?", "A salamander"],
    ["Which animal has fingerprints so close to a human’s that they can be mistaken for ours?", "The koala"],
  ]),
  boardCategory("The Game Shelf", [
    ["How many faces does a standard cube-shaped die have?", "Six"],
    ["How many squares make up a standard tic-tac-toe board?", "Nine"],
    ["What game uses a shuttlecock instead of a ball?", "Badminton"],
    ["In bowling, what is the name for three strikes in a row?", "A turkey"],
    ["How many squares are there on a standard Scrabble board?", "225"],
  ]),
  boardCategory("Space and Science", [
    ["What force keeps us on the ground?", "Gravity"],
    ["What gas makes up most of Earth's atmosphere?", "Nitrogen"],
    ["What is the chemical symbol for silver?", "Ag"],
    ["Which is the largest moon in our solar system?", "Ganymede"],
    ["What is the name of the boundary around a black hole that nothing can escape from?", "The event horizon"],
  ]),
];

// Closing clues for a shuffled board; the sample brings one more.
const extraFinals = [
  { category: "On the Map", question: "Which country has more islands than any other, with over 260,000 of them?", answer: "Sweden" },
  { category: "Happy Accidents", question: "Which kitchen appliance was invented after an engineer noticed a chocolate bar melting in his pocket near radar equipment?", answer: "The microwave oven" },
  { category: "The Human Body", question: "Which is the only bone in the human body that is not joined to any other bone?", answer: "The hyoid bone" },
];

const extraQuiz = [
  ["Which shape has five sides?", ["Pentagon", "Hexagon", "Octagon", "Trapezoid"]],
  ["Which spirit is the base of a classic margarita?", ["Tequila", "Gin", "Vodka", "Whiskey"]],
  ["Which gas is released by plants during photosynthesis?", ["Oxygen", "Helium", "Methane", "Hydrogen"]],
  ["What is the capital of Portugal?", ["Lisbon", "Porto", "Madrid", "Coimbra"]],
  ["Which animal makes a dam from branches?", ["Beaver", "Badger", "Otter", "Lynx"]],
  ["How many keys does a standard full-size piano have?", ["88", "76", "61", "96"]],
  ["Which ingredient turns milk into a basic chocolate milk drink?", ["Cocoa powder", "Ground coffee", "Baking soda", "Vanilla extract"]],
  ["Which continent is home to wild emperor penguins?", ["Antarctica", "Europe", "North America", "Asia"]],
  ["What is the smallest prime number?", ["2", "0", "1", "3"]],
  ["What part of a sailboat holds up its sail?", ["Mast", "Keel", "Rudder", "Bow"]],
].map(([question, options]) => ({ question, options, correct: 0 }));

const extraConnections = [
  [["Heel", "Laces", "Soles"], "Shoes"],
  [["Diamond", "Bat", "Glove"], "Baseball"],
  [["Cut", "Shuffle", "Deal"], "Playing cards"],
  [["Left lane", "Gutter", "Pins"], "Bowling"],
  [["Basil", "Pine nuts", "Parmesan"], "Pesto"],
  [["Bow", "Strings", "Chinrest"], "Violin"],
  [["Dial", "Hands", "Second"], "Analog clock"],
  [["Nile", "Delta", "Pharaohs"], "Ancient Egypt"],
].map(([clues, answer]) => ({ clues, answer }));

const partyTopics = ["House-party side quests", "Holiday mishaps and road trips", "Nostalgia and silly habits",
  "Food obsessions and late-night plans", "Group-chat lore", "Holiday traditions and impromptu adventures",
  "Travel disasters and happy accidents", "Guilty pleasures and harmless bad habits", "School days and first jobs",
  "Karaoke, dancing, and questionable talents", "Phone habits and internet rabbit holes", "Cooking experiments and kitchen fails"];
const extraPartyPrompts = {
  likely: [
    "adopt a mascot for the friend group",
    "run a silent disco out of their kitchen",
    "make a spreadsheet for ordering pizza",
    "win a scavenger hunt by asking a dog walker for directions",
    "pick a holiday destination after seeing one good sandwich",
    "become the unofficial photographer for a stranger’s birthday",
    "show up to brunch with a tiny trophy for everyone",
    "turn choosing a karaoke song into a committee meeting",
  ],
  never: [
    "joined the wrong group on a walking tour",
    "pretended the takeaway was for two people",
    "taken a photo of a dog and asked its owner’s name second",
    "said I was leaving and stayed for another hour",
    "gone to a different branch of the same restaurant by mistake",
    "bought a souvenir for myself and given it a gift tag",
    "clapped at the wrong moment in a theatre",
    "worn a costume to a party that turned out to be casual",
  ],
};

// The English question library. Other languages bring their own in src/i18n/.
export const library = {
  topics,
  partyTopics,
  categories: extraCategories,
  finals: extraFinals,
  quiz: extraQuiz,
  connections: extraConnections,
  party: extraPartyPrompts,
  titles: {
    likely: "The Group Vote",
    never: "That Actually Happened",
    board: "Category Shuffle",
    quiz: "Wildcard Quiz",
    connection: "Mystery Mix",
  },
};
const english = { samples, library };

export function surpriseTopic(currentTopic, random = Math.random, format, source = library) {
  const ideas = isPartyFormat(format) ? source.partyTopics : source.topics;
  const choices = ideas.filter((topic) => topic.toLowerCase() !== currentTopic.trim().toLowerCase());
  return choices[Math.floor(random() * choices.length)];
}

export function surpriseGame(format, random = Math.random, { samples, library } = english) {
  const title = library.titles[format];
  if (isPartyFormat(format)) {
    const extras = library.party[format].map((prompt) => ({ prompt }));
    return { title,
      items: structuredClone(shuffle([...samples[format].items, ...extras], random).slice(0, formats[format].count)) };
  }
  if (format === "board") {
    const categories = shuffle([...samples.board.categories, ...library.categories], random).slice(0, 5);
    const [final] = shuffle([samples.board.final, ...library.finals], random);
    return { title, categories: structuredClone(categories), final: { ...final } };
  }

  if (format === "quiz") {
    const items = shuffle([...samples.quiz.items, ...library.quiz], random).slice(0, formats.quiz.count);
    return {
      title,
      items: items.map((item) => {
        const answer = item.options[item.correct];
        const options = shuffle(item.options, random);
        return { ...item, options, correct: options.indexOf(answer) };
      }),
    };
  }

  const items = shuffle([...samples.connection.items, ...library.connections], random).slice(0, formats.connection.count);
  return { title, items: structuredClone(items) };
}
