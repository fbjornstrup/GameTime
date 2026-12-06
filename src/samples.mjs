export function boardCategory(name, questions) {
  return { name, items: questions.map(([question, answer]) => ({ question, answer })) };
}

function partyDeck(title, prompts) {
  return { title, items: prompts.map((prompt) => ({ prompt })) };
}

export const samples = {
  board: {
    title: "Movie Night",
    categories: [
      boardCategory("On the Screen", [
        ["Which yellow characters call Gru their boss?", "The Minions"],
        ["In which film does a boy named Kevin defend his house from two burglars?", "Home Alone"],
        ["Which 1975 film made a generation think twice about swimming, although its mechanical shark kept breaking down?", "Jaws"],
        ["Which 1995 film, the first feature made entirely with computer animation, stars a cowboy and a space ranger?", "Toy Story"],
        ["Which director of Spirited Away and My Neighbor Totoro has announced his retirement several times and kept coming back?", "Hayao Miyazaki"],
      ]),
      boardCategory("Snack Break", [
        ["Which snack is made by heating dried corn kernels until they burst?", "Popcorn"],
        ["What green fruit is the main ingredient in guacamole?", "Avocado"],
        ["Which baked snack is often twisted into a knot and sprinkled with coarse salt?", "A pretzel"],
        ["Which stackable crisps have been sold in a tube since the 1960s, so that they arrive unbroken?", "Pringles"],
        ["Nachos were first served in the 1940s in the Mexican town of Piedras Negras. Who are they named after?", "Their inventor, Ignacio “Nacho” Anaya"],
      ]),
      boardCategory("Sound & Music", [
        ["Which band’s four members walk over a zebra crossing on the cover of Abbey Road?", "The Beatles"],
        ["Which singer named her albums 19, 21, 25 and 30 after her age when she made them?", "Adele"],
        ["Which composer wrote the music for Star Wars, E.T. and Jurassic Park?", "John Williams"],
        ["Which Italian word tells musicians to get gradually louder, and is also used when anything builds to a peak?", "Crescendo"],
        ["Which composer wrote the music for The Lion King, Inception, and Interstellar?", "Hans Zimmer"],
      ]),
      boardCategory("Wild Card", [
        ["Which animal’s black-and-white stripes are as individual as a fingerprint?", "A zebra"],
        ["Which planet has a storm larger than Earth, known as the Great Red Spot?", "Jupiter"],
        ["Which sea creature has three hearts and eight arms?", "An octopus"],
        ["Which country covers more time zones than any other, twelve of them, thanks to its overseas territories?", "France"],
        ["Which planet spins on its side, tilted about 98 degrees?", "Uranus"],
      ]),
      boardCategory("Heroes & Villains", [
        ["Which boy wizard has a lightning-shaped scar on his forehead?", "Harry Potter"],
        ["Which superhero is Peter Parker behind the mask?", "Spider-Man"],
        ["Which villain tells Luke Skywalker, “I am your father”?", "Darth Vader"],
        ["Which adventuring archaeologist is famously afraid of snakes?", "Indiana Jones"],
        ["What is the name of the computer that turns on its crew in 2001: A Space Odyssey?", "HAL 9000"],
      ]),
    ],
    final: {
      category: "Box Office Giants",
      question: "Which 1997 film won 11 Oscars and was the first to take more than a billion dollars at the box office?",
      answer: "Titanic",
    },
  },
  quiz: {
    title: "A Little Bit of Everything",
    items: [
      ["Which country gave the world both the sauna and the Moomins?", ["Sweden", "Finland", "Norway", "Estonia"], 1],
      ["Which animal holds hands while it sleeps, so that it does not drift away from the others?", ["Seal", "Beaver", "Sea otter", "Penguin"], 2],
      ["Which painting was stolen from the Louvre in 1911 and came back two years later more famous than ever?", ["The Starry Night", "Girl with a Pearl Earring", "The Night Watch", "Mona Lisa"], 3],
      ["Which language has the most native speakers in the world?", ["Mandarin Chinese", "English", "Spanish", "Hindi"], 0],
      ["Which board game grew out of The Landlord’s Game, patented in 1904 to show how landlords get rich at their tenants’ expense?", ["Risk", "Monopoly", "Cluedo", "The Game of Life"], 1],
      ["Which organ can grow back to its full size even after more than half of it has been removed?", ["Heart", "Kidney", "Liver", "Lung"], 2],
      ["Which city was Japan’s capital for more than a thousand years before Tokyo?", ["Osaka", "Nara", "Nagasaki", "Kyoto"], 3],
      ["Which sport gave us the phrase “hat-trick”?", ["Football", "Cricket", "Ice hockey", "Rugby"], 1],
      ["Which planet takes longer to turn once on its axis than to travel once around the Sun?", ["Venus", "Mercury", "Mars", "Jupiter"], 0],
      ["The croissant is a French classic, but it began as the kipferl, brought to Paris in the 1830s by a businessman from which country?", ["Italy", "Belgium", "Austria", "Switzerland"], 2],
    ].map(([question, options, correct]) => ({ question, options, correct })),
  },
  connection: {
    title: "What’s the Link?",
    items: [
      [["Crust", "Slice", "Toppings"], "Pizza"],
      [["Silk", "Wax", "Honey"], "Made by insects"],
      [["Canary", "Banana", "School bus"], "Usually yellow"],
      [["Puck", "Rink", "Stick"], "Ice hockey"],
      [["Angola", "Brazil", "Portugal"], "Portuguese-speaking countries"],
      [["Cheddar", "Marathon", "Champagne"], "Named after places"],
      [["Podium", "Torch", "Five rings"], "The Olympic Games"],
      [["Larch", "Cedar", "Pine"], "Conifer trees"],
    ].map(([clues, answer]) => ({ clues, answer })),
  },
  likely: partyDeck("A Case of Main Character Energy", [
    "befriend an entire wedding party without knowing the couple",
    "turn a supermarket trip into a three-hour side quest",
    "pack seven outfits for a one-night trip",
    "send a voice note so long it needs chapters",
    "say “just the one” and be the last to leave",
    "reply to a message three days later as if nothing happened",
    "start a group chat just to decide what to call the group chat",
    "give a wedding speech nobody asked for",
    "book a flight at 2 a.m. and remember it at breakfast",
    "fall for the bartender before the first round arrives",
    "come home from a night out with a stranger’s life story and their mum’s recipe",
    "get a whole karaoke bar singing along, off key",
  ]),
  never: partyDeck("Small Confessions", [
    "spent longer picking a film than watching one",
    "practised an argument in the shower and won it",
    "cancelled plans and felt nothing but joy",
    "laughed at a joke I didn’t get and hoped nobody asked",
    "pretended my phone was ringing to escape a conversation",
    "liked a years-old photo while looking someone up",
    "got dressed up for a night that ended in sweatpants and takeout",
    "told a taxi driver my whole life story",
    "gone home “early” and been spotted an hour later somewhere else",
    "ended a date with a made-up emergency",
    "woken up to a food order I don’t remember placing",
    "kissed someone and forgotten their name by breakfast",
  ]),
};
