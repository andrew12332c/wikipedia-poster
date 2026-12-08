const ua = { "User-Agent": "WikiCollageMaker/1.0 (local collage; contact local)" };
const files = [
  "File:Lakers vs Nuggets 2013-01-06 (7).JPG",
  "File:Lakers In-Season Tournament court 2023.jpg",
];
const url =
  "https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1920&titles=" +
  files.map(encodeURIComponent).join("|");
const data = await (await fetch(url, { headers: ua })).json();
for (const page of Object.values(data.query.pages)) {
  const ii = page.imageinfo?.[0];
  console.log(page.title, ii?.width, ii?.height, "thumb", ii?.thumbwidth, ii?.thumbheight);
  console.log(ii?.thumburl?.split("?")[0]);
  console.log(ii?.url?.split("?")[0]);
}
