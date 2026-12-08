const ua = {
  "User-Agent": "WikiCollageMaker/1.0 (local collage; contact local)",
  "Api-User-Agent": "WikiCollageMaker/1.0",
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function get(url) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await sleep(attempt === 0 ? 1800 : 6000);
    const response = await fetch(url, { headers: ua });
    if (response.status === 429) continue;
    if (!response.ok) throw new Error(`${response.status} ${url.slice(0, 140)}`);
    return response.json();
  }
  throw new Error(`429 ${url.slice(0, 140)}`);
}

const titles = [
  "NewJeans",
  "Minji (singer)",
  "Hanni (singer)",
  "Danielle (singer)",
  "Haerin",
  "Hyein",
  "Min Hee-jin",
  "NewJeans discography",
  "NewJeans videography",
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
  "Kia Forum",
  "Chick Hearn",
  "Pau Gasol",
  "James Worthy",
  "Wilt Chamberlain",
  "Elgin Baylor",
  "Jeanie Buss",
  "Natural American Spirit",
  "Torrey Pines Golf Course",
  "Torrey Pines, San Diego",
  "Farmers Insurance Open",
  "Balboa Park Golf Course",
  "Mission Bay Golf Course",
  "Riverwalk Golf Club",
  "Steele Canyon Golf Club",
  "Maderas Golf Club",
  "Barona Creek Golf Club",
  "Admiral Baker Golf Course",
  "Coronado Municipal Golf Course",
  "Encinitas Ranch Golf Course",
  "La Jolla Country Club",
];

const pages = [];
for (let i = 0; i < titles.length; i += 12) {
  const slice = titles.slice(i, i + 12);
  const data = await get(
    "https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageimages|info&piprop=name&inprop=url&titles=" +
      slice.map(encodeURIComponent).join("|")
  );
  const hop = new Map();
  for (const row of data.query.redirects || []) hop.set(row.from, row.to);
  for (const row of data.query.normalized || []) hop.set(row.from, row.to);
  const byTitle = new Map(Object.values(data.query.pages).map((page) => [page.title, page]));
  for (const title of slice) {
    let key = title;
    const seen = new Set();
    while (hop.has(key) && !seen.has(key)) {
      seen.add(key);
      key = hop.get(key);
    }
    const page = byTitle.get(key) || { title, missing: true };
    pages.push({ requested: title, ...page });
  }
}

for (const page of pages) {
  console.log(
    [page.missing ? "NO" : "PAGE", page.requested, page.pageid || "", page.title, page.pageimage || "", page.fullurl || ""].join(" | ")
  );
}

const files = [
  "File:Minji (NewJeans) 220812.jpg",
  "File:Hyein (NewJeans) 220819.jpg",
  "File:2017 American Spirit-rear-side with tax-stamp.jpg",
  "File:Torrey Pines Golf Course - La Jolla, CA - panoramio.jpg",
  "File:Torrey Pines Golf Course clubhouse.jpg",
  "File:NewJeans 2023 MelonMusicAwards composite.jpg",
];
const info = await get(
  "https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1920&titles=" +
    files.map(encodeURIComponent).join("|")
);
for (const page of Object.values(info.query.pages)) {
  const ii = page.imageinfo?.[0];
  console.log("FILE", page.title, ii ? `${ii.thumbwidth}x${ii.thumbheight} ${ii.mime}` : "missing", ii?.thumburl?.split("?")[0]);
}
