import { formats } from "./game.mjs";
import { naughty } from "./naughty.mjs";
import { isPartyFormat, shuffle } from "./party.mjs";
import { boardCategory, samples } from "./samples.mjs";
import { roundsOf, topTenFormat } from "./top10.mjs";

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
    ["Which country is shaped like a boot kicking a ball?", "Italy"],
    ["The world’s largest coral reef system lies off the north-east coast of which country?", "Australia"],
    ["Which river flows through Vienna, Budapest and Belgrade on its way to the Black Sea?", "The Danube"],
    ["Which mountain city in Peru was the capital of the Inca Empire?", "Cusco"],
    ["Which country has the longest coastline in the world, more than 200,000 kilometres of it?", "Canada"],
  ]),
  boardCategory("Animal Kingdom", [
    ["What is a young frog called before it grows legs?", "A tadpole"],
    ["Which flightless bird lays the largest egg of any bird alive today?", "The ostrich"],
    ["Which are the only mammals that can truly fly?", "Bats"],
    ["Which Mexican salamander keeps its feathery gills as an adult and can regrow a lost leg?", "The axolotl"],
    ["Which marsupial has fingerprints so close to a human’s that they can be mistaken for ours?", "The koala"],
  ]),
  boardCategory("The Game Shelf", [
    ["Which game ends when one player says “checkmate”?", "Chess"],
    ["On a standard die, what do the numbers on opposite faces always add up to?", "Seven"],
    ["What game uses a shuttlecock instead of a ball?", "Badminton"],
    ["In bowling, what is the name for three strikes in a row?", "A turkey"],
    ["Which tower-building game takes its name from the Swahili word for “to build”?", "Jenga"],
  ]),
  boardCategory("Space and Science", [
    ["What force keeps us on the ground?", "Gravity"],
    ["Which gas makes up about 78 per cent of the air we breathe? It is not oxygen.", "Nitrogen"],
    ["Which metal is liquid at room temperature and was once used in thermometers?", "Mercury"],
    ["Which planet is so light for its size that it would float in water, if you could find a big enough bath?", "Saturn"],
    ["What is the name of the boundary around a black hole that nothing can escape from?", "The event horizon"],
  ]),
];

// Closing clues for a shuffled board; the sample brings one more.
const extraFinals = [
  { category: "On the Map", question: "Which country has more islands than any other, with over 260,000 of them?", answer: "Sweden" },
  { category: "The Toy Box", question: "Which toy takes its name from the Danish words for “play well”?", answer: "Lego" },
  { category: "The Human Body", question: "Which organ uses about a fifth of the body’s energy, although it is only about two per cent of its weight?", answer: "The brain" },
];

const extraQuiz = [
  ["Which shape are the cells of a honeycomb?", ["Hexagons", "Squares", "Circles", "Triangles"]],
  ["Which spirit is the base of a classic margarita?", ["Tequila", "Gin", "Vodka", "White rum"]],
  ["Where do polar bears and penguins meet in the wild?", ["Nowhere: there are no penguins in the Arctic", "In Greenland", "In northern Canada", "On Svalbard"]],
  ["Which European capital is built on fourteen islands?", ["Stockholm", "Copenhagen", "Amsterdam", "Helsinki"]],
  ["Which animal builds dams so large that the biggest can be seen from space?", ["Beaver", "Otter", "Badger", "Muskrat"]],
  ["Which side of a ship is port, when you face the bow?", ["The left", "The right", "The front", "The back"]],
  ["Which beans did the Aztecs use as money?", ["Cacao beans", "Coffee beans", "Vanilla beans", "Black beans"]],
  ["Which vegetable was mostly purple or yellow until Dutch growers made the orange kind popular?", ["Carrot", "Pumpkin", "Sweet potato", "Pepper"]],
  ["What do all the numbers on a roulette wheel add up to?", ["666", "365", "500", "777"]],
  ["Which instrument is played without being touched, by moving your hands near two antennas?", ["Theremin", "Glass harmonica", "Accordion", "Kazoo"]],
].map(([question, options]) => ({ question, options, correct: 0 }));

const extraConnections = [
  [["Heel", "Laces", "Sole"], "Shoes"],
  [["Diamond", "Glove", "Bat"], "Baseball"],
  [["Cut", "Shuffle", "Deal"], "Playing cards"],
  [["Gutter", "Lane", "Pins"], "Bowling"],
  [["Pine nuts", "Parmesan", "Basil"], "Pesto"],
  [["Chinrest", "Paganini", "Stradivarius"], "Violin"],
  [["Pendulum", "Dial", "Hands"], "A clock"],
  [["Papyrus", "Pharaohs", "Pyramids"], "Ancient Egypt"],
].map(([clues, answer]) => ({ clues, answer }));

// Ready-made Top 10 rounds. Every list was checked against the source it names before it went in, and a ranking
// with two places too close to call was left out: the order decides the points. A list that changes with the
// years says which year it means.
const extraLists = [
  {"question": "Which were the ten most populous countries in the world in 2024, according to the UN?", "source": "UN World Population Prospects 2024 (1 July 2024)", "answers": ["India", "China", "United States", "Indonesia", "Pakistan", "Nigeria", "Brazil", "Bangladesh", "Russia", "Ethiopia"], "outside": ["Mexico", "Japan", "Egypt"]},
  {"question": "Which are the ten largest countries in Africa by total area?", "source": "UN Statistics Division, Demographic Yearbook (surface area)", "answers": ["Algeria", "DR Congo", "Sudan", "Libya", "Chad", "Niger", "Angola", "Mali", "South Africa", "Ethiopia"], "outside": ["Mauritania", "Egypt", "Tanzania"]},
  {"question": "Which are the ten largest member states of the European Union by total area, counting France with its overseas departments?", "source": "Eurostat, via the EU’s country profiles (2026)", "answers": ["France", "Spain", "Sweden", "Germany", "Finland", "Poland", "Italy", "Romania", "Greece", "Bulgaria"], "outside": ["Hungary", "Portugal", "Austria"]},
  {"question": "Which are the ten largest US states by total area, land and water together?", "source": "US Census Bureau, State Area Measurements (2010)", "answers": ["Alaska", "Texas", "California", "Montana", "New Mexico", "Arizona", "Nevada", "Colorado", "Oregon", "Wyoming"], "outside": ["Michigan", "Minnesota", "Utah"]},
  {"question": "Which ten countries produced the most wine in 2024?", "source": "OIV, State of the World Vine and Wine Sector in 2024 (April 2025)", "answers": ["Italy", "France", "Spain", "United States", "Argentina", "Australia", "Chile", "South Africa", "Germany", "Portugal"], "outside": ["Russia", "Romania", "New Zealand"]},
  {"question": "Which ten teams topped the medal table of the 2024 Summer Olympics, ranked by gold medals?", "source": "IOC, Paris 2024 medal table (gold, then silver, then bronze)", "answers": ["United States", "China", "Japan", "Australia", "France", "Netherlands", "Great Britain", "South Korea", "Italy", "Germany"], "outside": ["New Zealand", "Canada", "Uzbekistan"]},
  {"question": "Which are the ten largest objects in the Solar System by diameter, the Sun included?", "source": "NASA planetary fact sheets and JPL satellite data", "answers": ["The Sun", "Jupiter", "Saturn", "Uranus", "Neptune", "Earth", "Venus", "Mars", "Ganymede", "Titan"], "outside": ["Mercury", "Callisto", "Io"]},
  {"question": "Which are the ten largest countries in South America by total area?", "source": "UN Statistics Division and national figures (total area)", "answers": ["Brazil", "Argentina", "Peru", "Colombia", "Bolivia", "Venezuela", "Chile", "Paraguay", "Ecuador", "Guyana"], "outside": ["Uruguay", "Suriname"]},
  {"question": "Which cities hosted the ten most recent Summer Olympic Games held by the end of 2024? The most recent is number 1.", "source": "IOC, list of Olympic Games host cities", "answers": ["Paris", "Tokyo", "Rio de Janeiro", "London", "Beijing", "Athens", "Sydney", "Atlanta", "Barcelona", "Seoul"], "outside": ["Los Angeles", "Moscow", "Montreal"]},
  {"question": "Which are the first ten elements of the periodic table, in order of atomic number?", "source": "IUPAC Periodic Table of the Elements", "answers": ["Hydrogen", "Helium", "Lithium", "Beryllium", "Boron", "Carbon", "Nitrogen", "Oxygen", "Fluorine", "Neon"], "outside": ["Sodium", "Magnesium", "Aluminium"]},
  {"question": "Which are the first ten letters of the Greek alphabet?", "source": "The Greek alphabet", "answers": ["Alpha", "Beta", "Gamma", "Delta", "Epsilon", "Zeta", "Eta", "Theta", "Iota", "Kappa"], "outside": ["Lambda", "Mu", "Nu"]},
];

// Topics for a Top 10 game the AI writes: ones with plenty of sound rankings.
const listTopics = ["Countries, cities and the map", "Sport: titles, medals and records", "Music charts and best-sellers", "Film and television by the numbers", "Space and the natural world", "Europe by the numbers", "Food and drink around the world", "A bit of everything"];

const partyTopics = ["House-party side quests", "Holiday mishaps and road trips", "Nights out and the morning after",
  "Food obsessions and late-night plans", "Group-chat lore", "Dating mishaps and awkward first meetings",
  "Travel disasters and happy accidents", "Guilty pleasures and harmless bad habits", "First jobs, bad bosses and office parties",
  "Karaoke, dancing, and questionable talents", "Phone habits and internet rabbit holes", "Flat-share chaos and kitchen fails"];
const extraPartyPrompts = {
  likely: [
    "make a spreadsheet for ordering pizza",
    "turn choosing a karaoke song into a committee meeting",
    "end up directing traffic at a party they didn’t host",
    "plan the after-party before the party has started",
    "turn a quick coffee into a five-hour catch-up",
    "know the bouncer, the DJ and the kebab-shop owner by name",
    "fall asleep at the pre-party and miss the party",
    "go on a first date and come back with a business plan",
  ],
  never: [
    "said I was leaving and stayed for another hour",
    "joined the wrong group on a walking tour",
    "worn a costume to a party that turned out to be casual",
    "given a present back to the person who gave it to me",
    "replied all to an email meant for one person",
    "called in sick the morning after a night out",
    "fallen asleep on the last train and woken up at the end of the line",
    "matched with someone I know on a dating app and panicked",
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
  lists: extraLists,
  listTopics,
  party: extraPartyPrompts,
  titles: {
    likely: "The Group Vote",
    never: "That Actually Happened",
    board: "Category Shuffle",
    quiz: "Wildcard Quiz",
    connection: "Mystery Mix",
    top10: "Top 10 Mix",
  },
};
const english = { samples, library, naughty };

export function surpriseTopic(currentTopic, random = Math.random, format, source = library, spicy) {
  // `spicy` is the language's Naughty content, given when that is the vibe picked.
  const ideas = isPartyFormat(format) && spicy ? spicy.topics : isPartyFormat(format) ? source.partyTopics
    : format === topTenFormat ? source.listTopics : source.topics;
  const choices = ideas.filter((topic) => topic.toLowerCase() !== currentTopic.trim().toLowerCase());
  return choices[Math.floor(random() * choices.length)];
}

// `vibe` is the tone picked for a card game. `rounds` is how many rounds a Top 10 game is to have; the other
// games have their format's own count.
export function surpriseGame(format, random = Math.random, { samples, library, naughty } = english, vibe, rounds) {
  const title = library.titles[format];
  if (isPartyFormat(format)) {
    if (vibe === "naughty") {
      return { title: naughty.titles[format],
        items: shuffle(naughty[format], random).slice(0, formats[format].count).map((prompt) => ({ prompt })) };
    }
    const extras = library.party[format].map((prompt) => ({ prompt }));
    return { title,
      items: structuredClone(shuffle([...samples[format].items, ...extras], random).slice(0, formats[format].count)) };
  }
  if (format === "board") {
    const categories = shuffle([...samples.board.categories, ...library.categories], random).slice(0, 5);
    const [final] = shuffle([samples.board.final, ...library.finals], random);
    return { title, categories: structuredClone(categories), final: { ...final } };
  }

  if (format === topTenFormat) {
    return { title, items: structuredClone(shuffle(library.lists, random).slice(0, roundsOf(rounds))) };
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
