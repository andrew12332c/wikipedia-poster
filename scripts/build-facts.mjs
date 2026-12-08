import { writeFile } from "node:fs/promises";

const ua = {
  "User-Agent": "WikiCollageMaker/1.0 (local collage; contact local)",
  "Api-User-Agent": "WikiCollageMaker/1.0",
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function get(url) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await sleep(attempt === 0 ? 1600 : 6000);
    const response = await fetch(url, { headers: ua });
    if (response.status === 429) continue;
    if (!response.ok) throw new Error(`${response.status} ${url.slice(0, 140)}`);
    return response.json();
  }
  throw new Error(`429 ${url.slice(0, 140)}`);
}

function cleanUrl(url) {
  return url.split("?")[0].replace("https://thumb.wikimedia.org", "https://upload.wikimedia.org");
}

function fileKey(name) {
  return name.replace(/^File:/i, "").replace(/_/g, " ").trim().toLowerCase();
}

const items = [
  { title: "NewJeans", caption: "[[NewJeans]] at the 2023 Melon Music Awards." },
  { title: "Minji (singer)", caption: "[[Minji (singer)|Minji]] of NewJeans." },
  { title: "Hanni (singer)", caption: "[[Hanni (singer)|Hanni]] of NewJeans." },
  { title: "Danielle (singer)", caption: "[[Danielle (singer)|Danielle]] of NewJeans." },
  { title: "Haerin", caption: "[[Haerin]] of NewJeans." },
  { title: "Hyein", caption: "[[Hyein]] of NewJeans." },
  { title: "Min Hee-jin", caption: "[[Min Hee-jin]], the producer who formed NewJeans." },
  { title: "NewJeans discography", caption: "[[NewJeans]] at their Incheon Airport ambassador ceremony." },
  { title: "NewJeans videography", caption: "[[NewJeans]] in a MegaStudy photograph." },
  { title: "LeBron James", caption: "[[LeBron James]] of the Los Angeles Lakers." },
  { title: "Anthony Davis", caption: "[[Anthony Davis]] of the Los Angeles Lakers." },
  { title: "Luka Dončić", caption: "[[Luka Dončić]], who plays for the Los Angeles Lakers." },
  { title: "Austin Reaves", caption: "[[Austin Reaves]] driving for the Los Angeles Lakers." },
  { title: "Magic Johnson", caption: "[[Magic Johnson]], who led the Lakers' Showtime teams." },
  { title: "Kareem Abdul-Jabbar", caption: "[[Kareem Abdul-Jabbar]], the Lakers center known for the skyhook." },
  { title: "Kobe Bryant", caption: "[[Kobe Bryant]], who spent his whole career with the Lakers." },
  { title: "Shaquille O'Neal", caption: "[[Shaquille O'Neal]], who won three championships with the Lakers." },
  { title: "Jerry West", caption: "[[Jerry West]], the Lakers guard whose silhouette became the NBA logo." },
  { title: "Phil Jackson", caption: "[[Phil Jackson]], who coached the Lakers to five championships." },
  { title: "Crypto.com Arena", caption: "[[Crypto.com Arena]], home of the Los Angeles Lakers." },
  { title: "Kia Forum", caption: "The [[Kia Forum]] in Inglewood, the Lakers' home from 1967 to 1999." },
  { title: "Chick Hearn", caption: "[[Chick Hearn]], who called Lakers games for four decades." },
  { title: "Pau Gasol", caption: "[[Pau Gasol]], who won two titles with the Lakers." },
  { title: "James Worthy", caption: "[[James Worthy]], a Showtime forward for the Lakers." },
  { title: "Wilt Chamberlain", caption: "[[Wilt Chamberlain]], who won a championship with the Lakers in 1972." },
  { title: "Elgin Baylor", caption: "[[Elgin Baylor]], the Lakers' forward through the 1960s." },
  { title: "Jeanie Buss", caption: "[[Jeanie Buss]], controlling owner of the Los Angeles Lakers." },
];

const titles = items.map((item) => item.title);
const pageByRequest = new Map();
const pages = [];
for (let i = 0; i < titles.length; i += 10) {
  const slice = titles.slice(i, i + 10);
  const data = await get(
    "https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageimages|info&piprop=thumbnail|name&pithumbsize=960&inprop=url&titles=" +
      slice.map(encodeURIComponent).join("|")
  );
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
files.push(
  "File:Los Angeles Lakers 2020 championship parade.jpg",
  "File:2017 American Spirit-rear-side with tax-stamp.jpg",
  "File:Torrey Pines Golf Course - La Jolla, CA - panoramio.jpg",
  "File:Torrey Pines Golf Course clubhouse.jpg"
);
const infoByKey = new Map();
for (let i = 0; i < files.length; i += 8) {
  const slice = files.slice(i, i + 8);
  const data = await get(
    "https://en.wikipedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1920&titles=" +
      slice.map(encodeURIComponent).join("|")
  );
  for (const page of Object.values(data.query.pages)) {
    if (page.missing) console.log("MISSING FILE", page.title);
    if (page.imageinfo?.[0]) infoByKey.set(fileKey(page.title), page.imageinfo[0]);
  }
}

const lakers = await get(
  "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=8&gsrsearch=" +
    encodeURIComponent("Los Angeles Lakers basketball game") +
    "&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=960"
);
console.log("\nLAKERS FILES");
for (const page of Object.values(lakers.query?.pages || {})) {
  const ii = page.imageinfo?.[0];
  console.log(page.title, ii?.thumbwidth, ii?.thumbheight, ii?.mime, ii?.extmetadata?.LicenseShortName?.value);
}

function wikiHref(target) {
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

const facts = [];
const skipped = [];
for (const item of items) {
  const page = pageByRequest.get(item.title.toLowerCase());
  if (!page || page.missing || !page.thumbnail || !page.pageimage) {
    skipped.push(item.title);
    continue;
  }
  const info = infoByKey.get(fileKey(page.pageimage));
  const mime = info?.mime || "";
  const width = info?.thumbwidth || info?.width || page.thumbnail.width;
  const height = info?.thumbheight || info?.height || page.thumbnail.height;
  if (!mime.startsWith("image/") || mime.includes("svg") || width < 280 || height < 160) {
    skipped.push(`${item.title} (${mime} ${width}x${height})`);
    continue;
  }
  facts.push({
    id: `wiki-${page.pageid}`,
    title: page.title,
    pageUrl: page.fullurl,
    imageUrl: cleanUrl(page.thumbnail.source),
    exportUrl: cleanUrl(info?.thumburl || info?.url || page.thumbnail.source),
    width,
    height,
    caption: parseMarkup(item.caption, page.fullurl, page.title),
  });
}

await writeFile(new URL("./new-facts.json", import.meta.url), JSON.stringify({ facts, skipped }, null, 2));
console.log("facts", facts.length, "skipped", skipped.join(" | "));
