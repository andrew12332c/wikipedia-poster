const ua = {
  "User-Agent": "WikiCollageMaker/1.0 (local collage; contact local)",
  "Api-User-Agent": "WikiCollageMaker/1.0",
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function get(url) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await sleep(attempt === 0 ? 2500 : 8000);
    const response = await fetch(url, { headers: ua });
    if (response.status === 429) continue;
    if (!response.ok) throw new Error(`${response.status} ${url.slice(0, 160)}`);
    return response.json();
  }
  throw new Error(`429 ${url.slice(0, 160)}`);
}

const titles = [
  "NewJeans",
  "Minji (NewJeans)",
  "Hanni (singer)",
  "Danielle Marsh",
  "Kang Haerin",
  "Hyein (NewJeans)",
  "Min Hee-jin",
  "ADOR",
  "New Jeans (EP)",
  "Get Up (EP)",
  "How Sweet (EP)",
  "Supernatural (NewJeans EP)",
  "OMG (NewJeans song)",
  "Attention (NewJeans song)",
  "Ditto (song)",
  "Super Shy",
  "ETA (song)",
  "Cool with You",
  "Hype Boy",
  "Cookie (NewJeans song)",
  "Hurt (NewJeans song)",
  "Bubble Gum (NewJeans song)",
  "Right Now (NewJeans song)",
  "ASAP (NewJeans song)",
  "Los Angeles Lakers",
  "LeBron James",
  "Anthony Davis",
  "Luka Dončić",
  "Austin Reaves",
  "Magic Johnson",
  "Kareem Abdul-Jabbar",
  "Kobe Bryant",
  "Shaquille O'Neal",
  "Jerry West",
  "Phil Jackson",
  "Crypto.com Arena",
  "Chick Hearn",
  "Pau Gasol",
  "James Worthy",
  "Wilt Chamberlain",
  "Elgin Baylor",
  "Jeanie Buss",
  "The Forum (Inglewood, California)",
  "Natural American Spirit",
  "Santa Fe Natural Tobacco Company",
  "Reynolds American",
  "Torrey Pines Golf Course",
  "Farmers Insurance Open",
  "2008 U.S. Open (golf)",
  "2021 U.S. Open (golf)",
  "Torrey Pines State Natural Reserve",
  "La Costa Resort and Spa",
];

const pages = [];
for (let i = 0; i < titles.length; i += 10) {
  const slice = titles.slice(i, i + 10);
  const data = await get(
    "https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageimages&piprop=thumbnail|name&pithumbsize=960&titles=" +
      slice.map(encodeURIComponent).join("|")
  );
  pages.push(...Object.values(data.query.pages));
  console.log("batch", i, "pages", pages.length);
}

const withImage = pages.filter((page) => page.pageimage && !page.missing);
const files = [...new Set(withImage.map((page) => `File:${page.pageimage}`))];
const infoByKey = new Map();
for (let i = 0; i < files.length; i += 10) {
  const slice = files.slice(i, i + 10);
  const data = await get(
    "https://en.wikipedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1920&titles=" +
      slice.map(encodeURIComponent).join("|")
  );
  for (const page of Object.values(data.query.pages)) {
    if (page.imageinfo?.[0]) {
      infoByKey.set(page.title.replace(/^File:/i, "").replace(/_/g, " ").toLowerCase(), page.imageinfo[0]);
    }
  }
}

for (const page of pages) {
  if (page.missing || !page.pageimage) {
    console.log(`NO | ${page.title}`);
    continue;
  }
  const info = infoByKey.get(page.pageimage.replace(/_/g, " ").toLowerCase());
  const mime = info?.mime || "";
  const w = info?.thumbwidth || info?.width || 0;
  const h = info?.thumbheight || info?.height || 0;
  const ok = mime.startsWith("image/") && !mime.includes("svg") && w >= 280 && h >= 160;
  console.log(`${ok ? "OK" : "SKIP"} | ${page.title} | ${page.pageimage} | ${w}x${h} | ${mime}`);
}
