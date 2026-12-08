import { mkdir, writeFile } from "node:fs/promises";

const items = [
  { title: "Shoebill", starter: true, caption: "The [[Shoebill]], a towering wading bird named for its enormous shoe-shaped bill." },
  { title: "Quokka", starter: true, caption: "The [[Quokka]], a cat-sized marsupial native to a few islands in southwest Australia." },
  { title: "Axolotl", starter: true, caption: "The [[Axolotl]], a salamander that stays aquatic, and fully larval, for its whole life." },
  { title: "Soda geyser", starter: true, caption: "A [[Soda geyser|Diet Coke and Mentos]] eruption: foam driven out by a sudden release of carbon dioxide." },
  { title: "Extreme ironing", starter: true, caption: "[[Extreme ironing]] on Rivelin Needle, a gritstone edge above Sheffield." },
  { title: "Tardigrade", starter: true, caption: "A [[Tardigrade]], or water bear: an eight-legged microscopic animal built to endure almost anything." },
  { title: "The cake is a lie", starter: true, caption: "\"[[The cake is a lie]]\": Portal graffiti warning that the promised reward is a trick." },
  { title: "Emu War", starter: true, caption: "An emu during the [[Emu War]], the 1932 Australian Army campaign against crop-raiding birds." },
  { title: "Psychrolutes marcidus", starter: true, caption: "The [[Psychrolutes marcidus|blobfish]], a deep-sea fish whose face sags into a frown at the surface." },
  { title: "Cooper's Hill Cheese-Rolling and Wake", starter: true, caption: "Racers chase a wheel of cheese down [[Cooper's Hill Cheese-Rolling and Wake|Cooper's Hill]] in Gloucestershire." },
  { title: "Olivia Rodrigo", caption: "[[Olivia Rodrigo]] performing at Glastonbury Festival in 2025." },
  { title: "Olivia Rodrigo discography", caption: "[[Olivia Rodrigo]] on the Unraveled Tour." },
  { title: "List of songs recorded by Olivia Rodrigo", caption: "[[Olivia Rodrigo]] playing guitar on the Guts World Tour." },
  { title: "Beabadoobee", caption: "[[Beabadoobee]] on stage, the singer born Beatrice Kristi Laus." },
  { title: "Sinatraa", caption: "Jay Won, known as [[Sinatraa]], at the 2018 Overwatch World Cup." },
  { title: "TenZ", caption: "[[TenZ]] in a Sentinels jersey. He competes in Valorant." },
  { title: "San Diego", caption: "[[San Diego]] from La Jolla Shores, looking down the coast." },
  { title: "La Jolla", caption: "[[La Jolla]], the coastal neighborhood of San Diego along the Pacific." },
  { title: "San Diego Zoo", caption: "The entrance to the [[San Diego Zoo]], which opened in Balboa Park in 1916." },
  { title: "Balboa Park (San Diego)", caption: "El Prado in [[Balboa Park (San Diego)|Balboa Park]], the museum plaza in San Diego." },
  { title: "Hotel del Coronado", caption: "The [[Hotel del Coronado]], the Victorian beach hotel across the bay from San Diego." },
  { title: "Cabrillo National Monument", caption: "The old lighthouse at [[Cabrillo National Monument]], on Point Loma above San Diego." },
  { title: "San Diego–Coronado Bridge", caption: "The [[San Diego–Coronado Bridge]], curving across San Diego Bay." },
  { title: "USS Midway Museum", caption: "The [[USS Midway Museum]], an aircraft carrier docked on the San Diego waterfront." },
  { title: "Gaslamp Quarter, San Diego", caption: "The [[Gaslamp Quarter, San Diego|Gaslamp Quarter]], the Victorian downtown of San Diego." },
  { title: "Soju", caption: "[[Soju]], the clear distilled spirit served at Korean tables." },
  { title: "Chamisul", caption: "A bottle of [[Chamisul]], the green-labeled soju from HiteJinro." },
  { title: "Fruit soju", caption: "A shelf of [[Fruit soju]], soju flavored with fruit." },
  { title: "Andong soju", caption: "[[Andong soju]], a traditional soju from Andong, much stronger than the everyday bottles." },
  { title: "Aye-aye", caption: "The [[Aye-aye]], a nocturnal lemur with a thin extra-long finger for prying grubs out of wood." },
  { title: "Naked mole-rat", caption: "The [[Naked mole-rat]], or sand puppy, a nearly hairless burrower from the Horn of Africa." },
  { title: "Star-nosed mole", caption: "A [[Star-nosed mole]]. Twenty-two fleshy rays on its nose find food by touch." },
  { title: "Goblin shark", caption: "The [[Goblin shark]], a deep-sea living fossil with a long, flattened snout." },
  { title: "Leafy seadragon", caption: "A [[Leafy seadragon]], a seahorse relative dressed up as a scrap of drifting seaweed." },
  { title: "Pink fairy armadillo", caption: "The [[Pink fairy armadillo]], the smallest armadillo, about 9 to 11 centimeters long." },
  { title: "Saiga antelope", caption: "A [[Saiga antelope]], whose swollen nose filters dust on the Eurasian steppe." },
  { title: "Okapi", caption: "The [[Okapi]], or forest giraffe, a striped relative of the giraffe found only in Congo." },
  { title: "Fossa (animal)", caption: "The [[Fossa (animal)|fossa]], Madagascar's largest carnivore, a cat-like hunter related to the mongoose." },
  { title: "Grimpoteuthis", caption: "A dumbo octopus, [[Grimpoteuthis]], named for the ear-like fins it flaps as it swims." },
  { title: "Kiwa hirsuta", caption: "The yeti crab [[Kiwa hirsuta]], a blind crab coated in silky blond bristles." },
  { title: "Macropinna microstoma", caption: "The Pacific [[Macropinna microstoma|barreleye]], a fish with a transparent head and upward-facing eyes." },
  { title: "Maratus", caption: "A male peacock spider, [[Maratus]], lifting colorful abdominal fans to court a mate." },
  { title: "Sarcastic fringehead", caption: "The [[Sarcastic fringehead]], a small fish with an enormous, brightly colored mouth." },
  { title: "Cymothoa exigua", caption: "[[Cymothoa exigua]], the tongue-eating louse, a parasite that replaces a fish's tongue." },
  { title: "Glaucus atlanticus", caption: "[[Glaucus atlanticus]], the blue sea dragon, a tiny sea slug that floats upside down." },
  { title: "Ophiocordyceps unilateralis", caption: "An ant overtaken by [[Ophiocordyceps unilateralis]], the fungus known as zombie-ant fungus." },
  { title: "Hagfish", caption: "A [[Hagfish]], a jawless fish that answers threats by producing startling amounts of slime." },
  { title: "Bombardier beetle", caption: "A [[Bombardier beetle]], which fires a hot chemical spray from the tip of its abdomen." },
  { title: "Vampire squid", caption: "The [[Vampire squid]], Vampyroteuthis infernalis — the name means \"vampire squid from hell.\"" },
  { title: "Solenodon", caption: "A [[Solenodon]], one of the few venomous mammals, delivering poison through grooved teeth." },
  { title: "Platypus", caption: "The [[Platypus]], an egg-laying mammal with a duck bill, a beaver tail, and venomous spurs." },
  { title: "Wombat", caption: "A [[Wombat]]. These stocky Australian marsupials leave droppings that are cube-shaped." },
  { title: "Ferret-legging", caption: "[[Ferret-legging]]: a contest to keep live ferrets inside one's trousers for as long as possible." },
  { title: "Wife-carrying", caption: "A [[Wife-carrying]] race. Whoever finishes the obstacle course first takes the prize." },
  { title: "Chess boxing", caption: "[[Chess boxing]] alternates rounds in the ring with rounds on the chessboard." },
  { title: "Bog snorkelling", caption: "[[Bog snorkelling]]: two lengths of a peat trench, in snorkel and flippers, with no swimming strokes." },
  { title: "Dwile flonking", caption: "[[Dwile flonking]], a pub game built around hurling a beer-soaked cloth at a ring of dancers." },
  { title: "Toe wrestling", caption: "[[Toe wrestling]] on a toedium: opponents lock toes and try to pin the other foot." },
  { title: "Gurning", caption: "A competitive [[Gurning|gurn]] — the sport of pulling the most distorted face possible." },
  { title: "Shin-kicking", caption: "[[Shin-kicking]] at the Cotswold Olimpicks, a sport that consists of kicking shins." },
  { title: "Exploding whale", caption: "The 1970 [[Exploding whale]] at Florence, Oregon, when dynamite met a beached carcass." },
  { title: "Great Molasses Flood", caption: "Aftermath of the [[Great Molasses Flood]], when a burst tank sent a wave of molasses through Boston." },
  { title: "London Beer Flood", caption: "The Horse Shoe Brewery, source of the 1814 [[London Beer Flood]]." },
  { title: "Dancing plague of 1518", caption: "A depiction of the [[Dancing plague of 1518]], when hundreds in Strasbourg danced for days." },
  { title: "Flying Spaghetti Monster", caption: "Touched by His Noodly Appendage, an icon of the [[Flying Spaghetti Monster]]." },
  { title: "Boaty McBoatface", caption: "[[Boaty McBoatface]], the research submarine named by a public internet vote." },
  { title: "Bielefeld conspiracy", caption: "A sign for [[Bielefeld conspiracy|Bielefeld]], the German city a joke conspiracy insists does not exist." },
  { title: "Paul the Octopus", caption: "[[Paul the Octopus]], who picked World Cup winners from boxes during the 2010 tournament." },
  { title: "Unsinkable Sam", caption: "Oscar, called [[Unsinkable Sam]], a ship's cat said to have survived three wartime sinkings." },
  { title: "Voynich manuscript", caption: "A page of the [[Voynich manuscript]], an illustrated codex in a script nobody has read." },
  { title: "Antikythera mechanism", caption: "A fragment of the [[Antikythera mechanism]], a 2nd-century BC Greek geared model of the sky." },
  { title: "Pioneer plaque", caption: "The [[Pioneer plaque]], a pictorial message bolted to a spacecraft leaving the solar system." },
  { title: "Wow! signal", caption: "The [[Wow! signal]], a powerful 1977 radio burst circled in red on the telescope printout." },
  { title: "Sailing stones", caption: "[[Sailing stones]] on Racetrack Playa, rocks that creep across the desert and leave long tracks." },
  { title: "Blood Falls", caption: "[[Blood Falls]], an iron-red brine spilling from Taylor Glacier onto the ice of Antarctica." },
  { title: "Darvaza gas crater", caption: "The [[Darvaza gas crater]] in Turkmenistan, nicknamed the Door to Hell, has burned for decades." },
  { title: "Richat Structure", caption: "The [[Richat Structure]] in Mauritania, a round geologic dome known as the Eye of Africa." },
  { title: "Crooked Forest", caption: "The [[Crooked Forest]], a grove of pines near Gryfino, Poland, each bent the same way." },
  { title: "Dracaena cinnabari", caption: "A [[Dracaena cinnabari|dragon blood tree]] on Socotra, named for the dark red color of its sap." },
  { title: "Eucalyptus deglupta", caption: "[[Eucalyptus deglupta|Rainbow eucalyptus]], whose bark sheds in strips of green, blue, orange, and maroon." },
  { title: "Amorphophallus titanum", caption: "The [[Amorphophallus titanum|titan arum]], a giant bloom famous for smelling like rotting flesh." },
  { title: "Rafflesia", caption: "[[Rafflesia|Rafflesia arnoldii]], the corpse lily, which opens one of the world's largest flowers." },
  { title: "Living root bridge", caption: "A [[Living root bridge]] in Meghalaya, grown by training rubber-fig roots across a stream." },
  { title: "Pareidolia", caption: "A cliff face at Dwejra, Gozo. [[Pareidolia]] is seeing a familiar shape where none was carved." },
  { title: "Aptronym", caption: "A butcher's shop named Van der Ham. An [[Aptronym]] is a name oddly suited to the person's work." },
];

const ua = {
  "User-Agent": "WikiCollageMaker/1.0 (local educational collage studio)",
  "Api-User-Agent": "WikiCollageMaker/1.0",
};

async function get(url) {
  const response = await fetch(url, { headers: ua });
  if (!response.ok) throw new Error(`${response.status} ${url.slice(0, 140)}`);
  return response.json();
}

function cleanUrl(url) {
  return url.split("?")[0].replace("https://thumb.wikimedia.org", "https://upload.wikimedia.org");
}

function wikiHref(target) {
  if (/^https?:\/\//i.test(target)) return target;
  return `https://en.wikipedia.org/wiki/${encodeURI(target.replace(/ /g, "_"))}`;
}

function parseMarkup(input, pageUrl, pageTitle) {
  const parts = [];
  const markup = /\[\[([^\]|]+?)(?:\|([^\]]+?))?\]\]/g;
  let last = 0;
  for (const match of input.matchAll(markup)) {
    const index = match.index ?? 0;
    if (index > last) parts.push({ text: input.slice(last, index) });
    const target = match[1].trim();
    const label = (match[2] ?? target).trim();
    const href = target.toLowerCase() === pageTitle.toLowerCase() ? pageUrl : wikiHref(target);
    parts.push({ text: label, href });
    last = index + match[0].length;
  }
  if (last < input.length) parts.push({ text: input.slice(last) });
  return parts.filter((part) => part.text);
}

function fileKey(name) {
  return name.replace(/^File:/i, "").replace(/_/g, " ").trim().toLowerCase();
}

const titles = items.map((item) => item.title);
const pageByRequest = new Map();
const pages = [];
for (let i = 0; i < titles.length; i += 20) {
  const slice = titles.slice(i, i + 20);
  const url =
    "https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageimages|info&piprop=thumbnail|name&pithumbsize=960&inprop=url&titles=" +
    slice.map(encodeURIComponent).join("|");
  const data = await get(url);
  const batch = Object.values(data.query.pages);
  pages.push(...batch);
  const hop = new Map();
  for (const row of data.query.normalized || []) hop.set(row.from.toLowerCase(), row.to.toLowerCase());
  for (const row of data.query.redirects || []) hop.set(row.from.toLowerCase(), row.to.toLowerCase());
  const byCanonical = new Map(batch.filter((page) => page.title).map((page) => [page.title.toLowerCase(), page]));
  for (const title of slice) {
    let key = title.toLowerCase();
    const seen = new Set();
    while (hop.has(key) && !seen.has(key)) {
      seen.add(key);
      key = hop.get(key);
    }
    const page = byCanonical.get(key);
    if (page) pageByRequest.set(title.toLowerCase(), page);
  }
}

const files = [...new Set(pages.filter((page) => page.pageimage).map((page) => `File:${page.pageimage}`))];
const infoByKey = new Map();
for (let i = 0; i < files.length; i += 40) {
  const slice = files.slice(i, i + 40);
  const url =
      "https://en.wikipedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1920&titles=" +
    slice.map(encodeURIComponent).join("|");
  const data = await get(url);
  for (const page of Object.values(data.query.pages)) {
    if (page.imageinfo?.[0]) infoByKey.set(fileKey(page.title), page.imageinfo[0]);
  }
}

const facts = [];
const starterIds = [];
const missing = [];

for (const item of items) {
  const page = pageByRequest.get(item.title.toLowerCase());
  if (!page || page.missing || !page.thumbnail || !page.pageimage) {
    missing.push(item.title);
    continue;
  }
  const info = infoByKey.get(fileKey(page.pageimage));
  const width = info?.thumbwidth || info?.width || page.thumbnail.width;
  const height = info?.thumbheight || info?.height || page.thumbnail.height;
  if (!width || !height || width < 280 || height < 160) {
    missing.push(`${item.title} (too small ${width}x${height})`);
    continue;
  }
  const pageUrl = page.fullurl;
  const fact = {
    id: `wiki-${page.pageid}`,
    title: page.title,
    pageUrl,
    imageUrl: cleanUrl(page.thumbnail.source),
    exportUrl: cleanUrl(info?.thumburl || info?.url || page.thumbnail.source),
    width,
    height,
    caption: parseMarkup(item.caption, pageUrl, page.title),
  };
  if (facts.some((existing) => existing.id === fact.id)) {
    missing.push(`${item.title} (duplicate of ${page.title})`);
    continue;
  }
  facts.push(fact);
  if (item.starter) starterIds.push(fact.id);
}

facts.push({
  id: "place-regents-pizza",
  title: "Regents Pizza",
  pageUrl: "https://www.regentspizza.com/",
  imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/Chicago-style_pizza.jpg/960px-Chicago-style_pizza.jpg",
  exportUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/Chicago-style_pizza.jpg/1920px-Chicago-style_pizza.jpg",
  width: 1920,
  height: 1273,
  caption: [
    { text: "Regents Pizza", href: "https://www.regentspizza.com/" },
    { text: " in La Jolla, serving Chicago deep dish and New York-style pizza." },
  ],
});

const banner = `/* Curated from English Wikipedia and Wikimedia Commons.\n   Captions are abridged from real article subjects; images are hotlinked thumbs. */\n`;
const source = `${banner}import type { Fact } from "../types";\n\nexport const starterIds: string[] = ${JSON.stringify(starterIds, null, 2)};\n\nexport const curatedFacts: Fact[] = ${JSON.stringify(facts, null, 2)};\n`;

const outUrl = new URL("../src/data/curated.ts", import.meta.url);
await mkdir(new URL("../src/data/", import.meta.url), { recursive: true });
await writeFile(outUrl, source, "utf8");
console.log(`wrote ${facts.length} facts, starters ${starterIds.length}`);
if (missing.length) console.log("skipped:", missing.join(" | "));
