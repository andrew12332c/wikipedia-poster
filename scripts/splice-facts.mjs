import { readFileSync, writeFileSync } from "node:fs";

const packed = JSON.parse(readFileSync(new URL("./new-facts.json", import.meta.url), "utf8"));
const facts = packed.facts.map((fact) => {
  if (fact.id !== "wiki-28357630") return fact;
  return {
    ...fact,
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/8/82/Anthony_Davis_Lakers_Cavaliers_%28cropped%29.jpg/960px-Anthony_Davis_Lakers_Cavaliers_%28cropped%29.jpg",
    exportUrl: "https://upload.wikimedia.org/wikipedia/commons/8/82/Anthony_Davis_Lakers_Cavaliers_%28cropped%29.jpg",
    width: 1920,
    height: 2607,
  };
});

const link = (text, href) => ({ text, href });
const plain = (text) => ({ text });

facts.unshift(
  {
    id: "wiki-72893",
    title: "Los Angeles Lakers",
    pageUrl: "https://en.wikipedia.org/wiki/Los_Angeles_Lakers",
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ad/Lakers_vs_Nuggets_2013-01-06_%287%29.JPG/960px-Lakers_vs_Nuggets_2013-01-06_%287%29.JPG",
    exportUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ad/Lakers_vs_Nuggets_2013-01-06_%287%29.JPG/1920px-Lakers_vs_Nuggets_2013-01-06_%287%29.JPG",
    width: 1920,
    height: 1440,
    caption: [link("Los Angeles Lakers", "https://en.wikipedia.org/wiki/Los_Angeles_Lakers"), plain(" against the Denver Nuggets in 2013.")],
  },
  {
    id: "place-lakers-court",
    title: "Los Angeles Lakers court",
    pageUrl: "https://en.wikipedia.org/wiki/Los_Angeles_Lakers",
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fe/Lakers_In-Season_Tournament_court_2023.jpg/960px-Lakers_In-Season_Tournament_court_2023.jpg",
    exportUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fe/Lakers_In-Season_Tournament_court_2023.jpg/1920px-Lakers_In-Season_Tournament_court_2023.jpg",
    width: 1920,
    height: 1440,
    caption: [plain("The "), link("Los Angeles Lakers", "https://en.wikipedia.org/wiki/Los_Angeles_Lakers"), plain(" in-season tournament court.")],
  },
  {
    id: "wiki-1036131",
    title: "Natural American Spirit",
    pageUrl: "https://en.wikipedia.org/wiki/Natural_American_Spirit",
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/d/df/2017_American_Spirit-rear-side_with_tax-stamp.jpg/960px-2017_American_Spirit-rear-side_with_tax-stamp.jpg",
    exportUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/d/df/2017_American_Spirit-rear-side_with_tax-stamp.jpg/1920px-2017_American_Spirit-rear-side_with_tax-stamp.jpg",
    width: 1920,
    height: 2858,
    caption: [
      plain("The back of a pack of "),
      link("Natural American Spirit", "https://en.wikipedia.org/wiki/Natural_American_Spirit"),
      plain(" cigarettes."),
    ],
  },
  {
    id: "wiki-870892",
    title: "Torrey Pines Golf Course",
    pageUrl: "https://en.wikipedia.org/wiki/Torrey_Pines_Golf_Course",
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Torrey_Pines_Golf_Course_-_La_Jolla%2C_CA_-_panoramio.jpg/960px-Torrey_Pines_Golf_Course_-_La_Jolla%2C_CA_-_panoramio.jpg",
    exportUrl: "https://upload.wikimedia.org/wikipedia/commons/2/2f/Torrey_Pines_Golf_Course_-_La_Jolla%2C_CA_-_panoramio.jpg",
    width: 1920,
    height: 1440,
    caption: [
      link("Torrey Pines Golf Course", "https://en.wikipedia.org/wiki/Torrey_Pines_Golf_Course"),
      plain(" in La Jolla, on the bluffs above the Pacific."),
    ],
  },
  {
    id: "place-torrey-clubhouse",
    title: "Torrey Pines clubhouse",
    pageUrl: "https://en.wikipedia.org/wiki/Torrey_Pines_Golf_Course",
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f3/Torrey_Pines_Golf_Course_clubhouse.jpg/960px-Torrey_Pines_Golf_Course_clubhouse.jpg",
    exportUrl:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f3/Torrey_Pines_Golf_Course_clubhouse.jpg/1920px-Torrey_Pines_Golf_Course_clubhouse.jpg",
    width: 1920,
    height: 832,
    caption: [plain("The clubhouse at "), link("Torrey Pines Golf Course", "https://en.wikipedia.org/wiki/Torrey_Pines_Golf_Course"), plain(".")],
  }
);

const curatedPath = new URL("../src/data/curated.ts", import.meta.url);
const source = readFileSync(curatedPath, "utf8");
const marker = '    "id": "wiki-317392"';
const index = source.indexOf(marker);
if (index < 0) throw new Error("insertion point missing");
const block = facts.map((fact) => JSON.stringify(fact, null, 2).replace(/^/gm, "  ")).join(",\n") + ",\n";
writeFileSync(curatedPath, source.slice(0, index) + block + source.slice(index));
console.log("inserted", facts.length);
