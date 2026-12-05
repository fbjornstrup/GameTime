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
        ["What is the name of the kingdom in Frozen?", "Arendelle"],
        ["Which 1995 film features characters named Woody, Buzz, and Sid?", "Toy Story"],
        ["Which director made Spirited Away and My Neighbor Totoro?", "Hayao Miyazaki"],
      ]),
      boardCategory("Snack Break", [
        ["Which snack is made by heating dried corn kernels until they burst?", "Popcorn"],
        ["What green fruit is the main ingredient in guacamole?", "Avocado"],
        ["Which baked snack is often twisted into a knot and sprinkled with coarse salt?", "A pretzel"],
        ["What type of chickpea flour is traditionally used to make the thin, crispy Indian snack sev?", "Besan, or gram flour"],
        ["Nachos were first served in the 1940s in the Mexican town of Piedras Negras. Who are they named after?", "Their inventor, Ignacio “Nacho” Anaya"],
      ]),
      boardCategory("Sound & Music", [
        ["Which instrument usually has 88 keys?", "Piano"],
        ["Which band originally recorded “Here Comes the Sun”?", "The Beatles"],
        ["Who composed the original score for Jurassic Park?", "John Williams"],
        ["What is the musical term for gradually getting louder?", "Crescendo"],
        ["Which composer wrote the music for The Lion King, Inception, and Interstellar?", "Hans Zimmer"],
      ]),
      boardCategory("Wild Card", [
        ["How many sides does a hexagon have?", "Six"],
        ["What is the largest planet in our solar system?", "Jupiter"],
        ["Which sea creature has three hearts and eight arms?", "An octopus"],
        ["What is the name of the imaginary line at approximately 23.5° north latitude?", "The Tropic of Cancer"],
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
      ["Which city is known for the Colosseum?", ["Athens", "Rome", "Paris", "Istanbul"], 1],
      ["How many rings appear on the Olympic symbol?", ["Four", "Five", "Six", "Seven"], 1],
      ["Which of these animals is a mammal?", ["Penguin", "Shark", "Dolphin", "Octopus"], 2],
      ["Which board game includes a piece called a rook?", ["Checkers", "Backgammon", "Go", "Chess"], 3],
      ["What does a barista usually make?", ["Coffee", "Sushi", "Ice cream", "Bread"], 0],
      ["Which planet is closest to the Sun?", ["Venus", "Mercury", "Earth", "Mars"], 1],
      ["What does the French word fromage mean?", ["Bread", "Jam", "Cheese", "Butter"], 2],
      ["Which person painted The Starry Night?", ["Frida Kahlo", "Vincent van Gogh", "Claude Monet", "Salvador Dalí"], 1],
      ["Which country contains the city of Kyoto?", ["South Korea", "Thailand", "China", "Japan"], 3],
      ["What is the largest internal organ in the human body?", ["Heart", "Liver", "Brain", "Lung"], 1],
    ].map(([question, options, correct]) => ({ question, options, correct })),
  },
  connection: {
    title: "What’s the Link?",
    items: [
      [["Crust", "Slice", "Toppings"], "Pizza"],
      [["Stamp", "Envelope", "Postmark"], "Mail"],
      [["Canary", "Banana", "School bus"], "Usually yellow"],
      [["Puck", "Rink", "Stick"], "Ice hockey"],
      [["Mercury", "Venus", "Neptune"], "Planets in our solar system"],
      [["Shelf", "Spine", "Chapter"], "Books"],
      [["Torch", "Medal", "Podium"], "The Olympic Games"],
      [["Spruce", "Pine", "Fir"], "Conifer trees"],
    ].map(([clues, answer]) => ({ clues, answer })),
  },
  likely: partyDeck("A Case of Main Character Energy", [
    "befriend an entire wedding party without knowing the couple",
    "turn a supermarket trip into a three-hour side quest",
    "accidentally become a regular at a café in another country",
    "plan a road trip around where to get the best fries",
    "bring a fully labelled emergency snack bag",
    "give a dramatic acceptance speech after winning rock-paper-scissors",
    "end up directing traffic at a party they didn’t host",
    "give a plant a name and introduce it to guests",
    "pack seven outfits for a one-night trip",
    "create a playlist for assembling flat-pack furniture",
    "start a group chat just to decide what to call the group chat",
    "host a game show from the back seat of a taxi",
  ]),
  never: partyDeck("Small Confessions", [
    "ordered two desserts because choosing felt unfair",
    "practised a conversation in the shower",
    "packed a book for a holiday and opened it for the first time on the way home",
    "used a song as a timer while cooking",
    "waved back at someone who was waving at the person behind me",
    "named a household appliance",
    "got dressed up for a night that ended in sweatpants and takeout",
    "laughed at a joke only after I got home",
    "created an imaginary backstory for a stranger on the train",
    "worn my shirt inside out all morning",
    "spent longer picking a film than watching one",
    "rehearsed my pretend award speech",
  ]),
};
