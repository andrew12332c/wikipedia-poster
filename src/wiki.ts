import { linkifyTitle } from "./caption";
import type { Fact } from "./types";

type WikiThumb = { source: string; width: number; height: number };

type WikiPage = {
  pageid?: number;
  title?: string;
  missing?: boolean;
  fullurl?: string;
  extract?: string;
  pageimage?: string;
  thumbnail?: WikiThumb;
};

type ImageInfo = {
  thumburl?: string;
  thumbwidth?: number;
  thumbheight?: number;
  url?: string;
  width?: number;
  height?: number;
  mime?: string;
  extmetadata?: { ImageDescription?: { value?: string } };
};

const API = "https://en.wikipedia.org/w/api.php";

function fileKey(name: string): string {
  return name.replace(/^File:/i, "").replace(/_/g, " ").trim().toLowerCase();
}

export function cleanWikiUrl(url: string): string {
  return url.split("?")[0].replace("https://thumb.wikimedia.org", "https://upload.wikimedia.org");
}

function plainFromHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
}

function tidy(text: string): string {
  return text
    .replace(/^\s*(English|en)\s*:\s*/i, "")
    .replace(/\[\d+\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function clip(text: string, max = 170): string {
  const clean = tidy(text);
  if (clean.length <= max) return clean;
  const slice = clean.slice(0, max);
  const sentence = Math.max(slice.lastIndexOf(". "), slice.lastIndexOf("! "), slice.lastIndexOf("? "));
  if (sentence > 70) return slice.slice(0, sentence + 1);
  return `${slice.replace(/\s+\S*$/, "")}…`;
}

function usableDescription(text: string): boolean {
  if (text.length < 18 || text.length > 170) return false;
  return !/license|permission|copyright|creative commons|all rights reserved|i, the copyright|own work/i.test(
    text
  );
}

async function getJson(params: Record<string, string>, signal?: AbortSignal): Promise<unknown> {
  const url = new URL(API);
  url.search = new URLSearchParams({ ...params, format: "json", origin: "*" }).toString();
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Wikipedia returned ${response.status}`);
  const data = (await response.json()) as { error?: { info?: string } };
  if (data.error) throw new Error(data.error.info || "Wikipedia error");
  return data;
}

async function imageInfoFor(filenames: string[], signal?: AbortSignal): Promise<Map<string, ImageInfo>> {
  const map = new Map<string, ImageInfo>();
  if (!filenames.length) return map;
  for (let index = 0; index < filenames.length; index += 40) {
    const slice = filenames.slice(index, index + 40);
    const data = (await getJson(
      {
        action: "query",
        titles: slice.join("|"),
        prop: "imageinfo",
        iiprop: "url|size|mime|extmetadata",
        iiurlwidth: "1920",
        iiextmetadatafilter: "ImageDescription",
      },
      signal
    )) as { query?: { pages?: Record<string, { title?: string; imageinfo?: ImageInfo[] }> } };
    for (const page of Object.values(data.query?.pages || {})) {
      const info = page.imageinfo?.[0];
      if (page.title && info) map.set(fileKey(page.title), info);
    }
  }
  return map;
}

function factFromPage(page: WikiPage, info?: ImageInfo): Fact | null {
  if (!page.pageid || !page.title || !page.thumbnail?.source) return null;
  const mime = info?.mime || "";
  if (mime.startsWith("video") || mime.startsWith("audio")) return null;
  const source = info?.thumburl || page.thumbnail.source;
  if (/\.(svg|webm|ogv|ogg)$/i.test(source.split("?")[0])) return null;
  const width = info?.thumbwidth || info?.width || page.thumbnail.width;
  const height = info?.thumbheight || info?.height || page.thumbnail.height;
  if (!width || !height || width < 280 || height < 180) return null;

  const description = info?.extmetadata?.ImageDescription?.value
    ? tidy(plainFromHtml(info.extmetadata.ImageDescription.value))
    : "";
  const extract = tidy(page.extract || "");
  const raw = usableDescription(description) ? description : extract;
  if (!raw) return null;

  const pageUrl = page.fullurl || `https://en.wikipedia.org/wiki/${encodeURI(page.title.replace(/ /g, "_"))}`;
  const exportUrl = cleanWikiUrl(info?.thumburl || info?.url || source);
  const imageUrl = cleanWikiUrl(page.thumbnail.source);

  return {
    id: `wiki-${page.pageid}`,
    title: page.title,
    pageUrl,
    imageUrl,
    exportUrl,
    width,
    height,
    caption: linkifyTitle(clip(raw), page.title, pageUrl),
  };
}

export async function searchWikipedia(query: string, signal: AbortSignal): Promise<Fact[]> {
  const data = (await getJson(
    {
      action: "query",
      generator: "search",
      gsrsearch: query,
      gsrlimit: "16",
      gsrnamespace: "0",
      redirects: "1",
      prop: "pageimages|extracts|info",
      piprop: "thumbnail|name",
      pithumbsize: "960",
      exintro: "1",
      explaintext: "1",
      exchars: "220",
      inprop: "url",
    },
    signal
  )) as { query?: { pages?: Record<string, WikiPage> } };

  const pages = Object.values(data.query?.pages || {}).filter((page) => page.pageimage && page.thumbnail);
  const infos = await imageInfoFor(
    pages.map((page) => `File:${page.pageimage}`),
    signal
  );

  return pages
    .map((page) => factFromPage(page, infos.get(fileKey(page.pageimage || ""))))
    .filter((fact): fact is Fact => Boolean(fact))
    .sort((a, b) => a.title.localeCompare(b.title));
}
