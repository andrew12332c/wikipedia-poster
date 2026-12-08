import type { CaptionPart } from "./types";

export function parseMarkup(input: string): CaptionPart[] {
  const parts: CaptionPart[] = [];
  const text = input.replace(/\s+/g, " ").trim();
  if (!text) return [];
  const markup = /\[\[([^\]|]+?)(?:\|([^\]]+?))?\]\]/g;
  let last = 0;
  for (const match of text.matchAll(markup)) {
    const index = match.index ?? 0;
    if (index > last) parts.push({ text: text.slice(last, index) });
    const target = match[1].trim();
    const label = (match[2] ?? match[1]).trim();
    parts.push({ text: label, href: wikiHref(target) });
    last = index + match[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts.filter((part) => part.text.length > 0);
}

export function wikiHref(target: string): string {
  if (/^https?:\/\//i.test(target)) return target;
  const title = target.replace(/ /g, "_");
  return `https://en.wikipedia.org/wiki/${encodeURI(title)}`;
}

export function captionText(parts: CaptionPart[]): string {
  return parts.map((part) => part.text).join("");
}

export function linkifyTitle(text: string, title: string, href: string): CaptionPart[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const idx = clean.toLowerCase().indexOf(title.toLowerCase());
  if (idx < 0 || title.length < 3) return [{ text: clean }];
  const parts: CaptionPart[] = [];
  if (idx > 0) parts.push({ text: clean.slice(0, idx) });
  parts.push({ text: clean.slice(idx, idx + title.length), href });
  const rest = clean.slice(idx + title.length);
  if (rest) parts.push({ text: rest });
  return parts;
}
