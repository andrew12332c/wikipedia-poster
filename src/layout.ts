import type { GridItem } from "./justify";
import { justifyBoxes } from "./justify";
import type { CaptionPart, Fact, NameLetter } from "./types";
import { MIN_FACTS, PRINT_HEIGHT_IN, PRINT_WIDTH_IN, SLOT_COUNT } from "./types";

export type Token = { text: string; href?: string; width: number };
export type Line = Token[];

export type PlacedFact = {
  fact: Fact;
  /** Set when this tile is a letter in the centered name. */
  glyph?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  image: { x: number; y: number; w: number; h: number };
  caption: { x: number; y: number; w: number; h: number };
  lines: Line[];
  fontSize: number;
  lineHeight: number;
};

export type PaperSlot = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
};

export type PosterLayout = {
  width: number;
  height: number;
  fontSize: number;
  lineHeight: number;
  border: number;
  cards: PlacedFact[];
  slots: PaperSlot[];
};

const measureCanvas: { current: HTMLCanvasElement | null } = { current: null };

function measureWidth(text: string, font: string): number {
  if (typeof document === "undefined") return text.length * 8;
  if (!measureCanvas.current) measureCanvas.current = document.createElement("canvas");
  const ctx = measureCanvas.current.getContext("2d");
  if (!ctx) return text.length * 8;
  ctx.font = font;
  return ctx.measureText(text).width;
}

function tokenize(parts: CaptionPart[]): { text: string; href?: string }[] {
  const tokens: { text: string; href?: string }[] = [];
  for (const part of parts) {
    const bits = part.text.split(/(\s+)/);
    for (const bit of bits) {
      if (bit) tokens.push({ text: bit, href: part.href });
    }
  }
  return tokens;
}

export function wrapCaption(
  parts: CaptionPart[],
  maxWidth: number,
  font: string,
  lineHeight: number,
  maxLines: number
): { lines: Line[]; height: number } {
  const tokens = tokenize(parts);
  const lines: Line[] = [];
  let line: Line = [];
  let lineWidth = 0;

  const pushToken = (token: { text: string; href?: string }, width: number) => {
    line.push({ ...token, width });
    lineWidth += width;
  };

  const ellipsize = (token: { text: string; href?: string }) => {
    let cut = token.text.trim();
    const ellipsis = "…";
    while (cut.length > 1 && measureWidth(`${cut}${ellipsis}`, font) > maxWidth) cut = cut.slice(0, -1);
    const text = `${cut}${ellipsis}`;
    pushToken({ text, href: token.href }, measureWidth(text, font));
  };

  for (const token of tokens) {
    const isSpace = /^\s+$/.test(token.text);
    if (isSpace && line.length === 0) continue;
    const width = measureWidth(token.text, font);
    if (width > maxWidth && !isSpace) {
      if (line.length) {
        lines.push(line);
        line = [];
        lineWidth = 0;
      }
      ellipsize(token);
      continue;
    }
    if (line.length && lineWidth + width > maxWidth) {
      lines.push(line);
      line = [];
      lineWidth = 0;
      if (isSpace) continue;
    }
    pushToken(token, width);
  }
  if (line.length) lines.push(line);
  if (!lines.length) lines.push([]);

  let capped = lines;
  if (lines.length > maxLines) {
    capped = lines.slice(0, maxLines);
    const last = capped[maxLines - 1].slice();
    while (last.length && /^\s+$/.test(last[last.length - 1].text)) last.pop();
    const ellipsis = "…";
    const ellipsisWidth = measureWidth(ellipsis, font);
    let used = last.reduce((sum, token) => sum + token.width, 0);
    while (last.length && used + ellipsisWidth > maxWidth) {
      used -= last.pop()!.width;
      while (last.length && /^\s+$/.test(last[last.length - 1].text)) {
        used -= last.pop()!.width;
      }
    }
    last.push({ text: ellipsis, width: ellipsisWidth });
    capped[maxLines - 1] = last;
  }

  return { lines: capped, height: Math.max(1, capped.length) * lineHeight };
}

type Frame = { x: number; y: number; w: number; h: number };

const PAGE_ASPECT = PRINT_HEIGHT_IN / PRINT_WIDTH_IN;
const MARGIN_IN = 1;
const PAD_RATIO = 0.03;
const CAPTION_RATIO = 0.125;

function photoAspect(fact: Fact): number {
  if (fact.width > 40 && fact.height > 40) return fact.width / fact.height;
  return 1.15;
}

/** Card shape: the photo, a small caption, and the white margin around both. */
function cardAspect(fact: Fact): number {
  const photo = photoAspect(fact);
  return 1 / (PAD_RATIO * 2 + CAPTION_RATIO + (1 - PAD_RATIO * 2) / photo);
}

function sheetItems(facts: Fact[]): GridItem[] {
  const items: GridItem[] = facts.map((fact) => ({ id: fact.id, aspect: cardAspect(fact) }));
  if (facts.length >= MIN_FACTS) return items;
  while (items.length < SLOT_COUNT) {
    items.push({ id: `hole-${items.length}`, aspect: 0.85, placeholder: true });
  }
  return items;
}

function wordsOf(name: string, letters: NameLetter[]): NameLetter[][] {
  const tokens = name.trim().split(/\s+/).filter(Boolean);
  let cursor = 0;
  const words: NameLetter[][] = [];
  for (const token of tokens) {
    const count = [...token].filter((char) => /[A-Za-z0-9'’\-]/u.test(char)).length;
    if (!count) continue;
    words.push(letters.slice(cursor, cursor + count));
    cursor += count;
  }
  if (!words.length && letters.length) words.push(letters);
  return words.filter((word) => word.length);
}

export function layoutPoster(
  facts: Fact[],
  letters: NameLetter[],
  friendName: string,
  canvasW: number
): PosterLayout {
  const width = Math.max(1, canvasW);
  const height = Math.max(1, Math.round(width * PAGE_ASPECT));
  const scale = width / PRINT_WIDTH_IN;
  const margin = MARGIN_IN * scale;
  const gap = Math.max(4, 0.16 * scale);
  const border = Math.max(1, width * 0.0007);
  const contentW = Math.max(40, width - margin * 2);
  const contentH = Math.max(40, height - margin * 2);
  const contentX = margin;
  const contentY = margin;
  const fontSize = Math.max(8, width * 0.011);
  const lineHeight = fontSize * 1.28;

  const placePhoto = (fact: Fact, frame: Frame, into: PlacedFact[]) => {
    const pad = Math.max(3, frame.w * PAD_RATIO);
    const textW = Math.max(16, frame.w - pad * 2);
    const cardFont = Math.max(8, frame.w * 0.052);
    const cardLine = cardFont * 1.25;
    const font = `400 ${cardFont}px Inter, Helvetica, Arial, sans-serif`;
    const wrapped = wrapCaption(fact.caption, textW, font, cardLine, 2);
    const used = Math.min(
      2,
      Math.max(1, wrapped.lines.filter((line) => line.some((token) => token.text.trim())).length)
    );
    const captionH = cardLine * used;
    const imageY = frame.y + pad;
    const captionY = frame.y + frame.h - pad * 0.7 - captionH;
    const imageH = Math.max(8, captionY - imageY - pad * 0.45);
    into.push({
      fact,
      x: frame.x,
      y: frame.y,
      w: frame.w,
      h: frame.h,
      image: { x: frame.x + pad, y: imageY, w: textW, h: imageH },
      caption: { x: frame.x + pad, y: captionY, w: textW, h: captionH },
      lines: wrapped.lines.slice(0, used),
      fontSize: cardFont,
      lineHeight: cardLine,
    });
  };

  const cards: PlacedFact[] = [];
  const slots: PaperSlot[] = [];
  const nameWords = wordsOf(friendName, letters);
  const hasName = nameWords.length > 0;
  const letterCount = nameWords.reduce((sum, word) => sum + word.length, 0);
  const nameBand = hasName ? Math.min(width * 0.16, Math.max(64, contentW / Math.max(letterCount, 1))) : 0;
  const nameH = hasName ? Math.min(nameBand, contentH * 0.22) : 0;
  const midpoint = hasName ? Math.ceil(facts.length / 2) : facts.length;
  const above = facts.slice(0, midpoint);
  const below = hasName ? facts.slice(midpoint) : [];
  const nameGaps = hasName ? (above.length ? gap : 0) + (below.length ? gap : 0) : 0;
  const photoH = Math.max(20, contentH - nameH - nameGaps);
  const topH = !hasName ? contentH : !above.length ? 0 : !below.length ? photoH : photoH * (above.length / facts.length);
  const bottomH = !hasName ? 0 : photoH - topH;

  const paint = (rect: Frame, list: Fact[], withSlots: boolean) => {
    const items = withSlots ? sheetItems(list) : list.map((fact) => ({ id: fact.id, aspect: cardAspect(fact) }));
    if (!items.length || rect.w < 8 || rect.h < 8) return;
    const boxes = justifyBoxes(items, rect.w / scale, rect.h / scale);
    const byId = new Map(list.map((fact) => [fact.id, fact]));
    for (const box of boxes) {
      const frame = {
        x: rect.x + box.x * scale,
        y: rect.y + box.y * scale,
        w: box.w * scale,
        h: box.h * scale,
      };
      if (box.placeholder) {
        slots.push({ id: box.id, ...frame });
        continue;
      }
      const fact = byId.get(box.id);
      if (fact) placePhoto(fact, frame, cards);
    }
  };

  if (above.length || !hasName) paint({ x: contentX, y: contentY, w: contentW, h: Math.max(topH, 1) }, hasName ? above : facts, !hasName);

  if (hasName) {
    const nameY = contentY + topH + (above.length ? gap : 0);
    const wordGap = gap * 2.2;
    const inner = contentW - wordGap * Math.max(0, nameWords.length - 1);
    let tileSize = Math.min(nameH, inner / Math.max(letterCount, 1) - gap);
    const widthOfWords = (size: number) =>
      nameWords.reduce((sum, word) => sum + word.length * size + gap * Math.max(0, word.length - 1), 0) +
      wordGap * Math.max(0, nameWords.length - 1);
    if (widthOfWords(tileSize) > contentW) {
      tileSize = Math.max(22, (contentW - wordGap * Math.max(0, nameWords.length - 1)) / letterCount - gap);
    }
    const rowW = widthOfWords(tileSize);
    let x = contentX + Math.max(0, (contentW - rowW) / 2);
    const nameFont = Math.max(8, tileSize * 0.13);
    const nameLine = nameFont * 1.2;
    nameWords.forEach((word, wordIndex) => {
      word.forEach((letter, letterIndex) => {
        const parts = letter.caption.trim() ? [{ text: letter.caption.trim() }] : [];
        const wrapped = wrapCaption(
          parts,
          Math.max(16, tileSize),
          `400 ${nameFont}px Inter, Helvetica, Arial, sans-serif`,
          nameLine,
          2
        );
        const captionH = parts.length ? nameLine * 2 : 0;
        const y = nameY + Math.max(0, (nameH - tileSize - captionH) / 2);
        cards.push({
          glyph: letter.char,
          fact: {
            id: letter.id,
            title: letter.char,
            pageUrl: "",
            imageUrl: letter.imageUrl || "",
            exportUrl: letter.imageUrl || "",
            width: 1,
            height: 1,
            caption: parts,
          },
          x,
          y,
          w: tileSize,
          h: tileSize + captionH,
          image: { x, y, w: tileSize, h: tileSize },
          caption: { x, y: y + tileSize, w: tileSize, h: captionH },
          lines: wrapped.lines,
          fontSize: nameFont,
          lineHeight: nameLine,
        });
        x += tileSize + (letterIndex < word.length - 1 ? gap : 0);
      });
      if (wordIndex < nameWords.length - 1) x += wordGap;
    });
  }

  if (below.length) {
    paint(
      { x: contentX, y: contentY + topH + nameH + nameGaps, w: contentW, h: bottomH },
      below,
      false
    );
  }

  return { width, height, fontSize, lineHeight, border, cards, slots };
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to === from || to === from + 1) return list;
  const next = list.slice();
  const [item] = next.splice(from, 1);
  const dest = to > from ? to - 1 : to;
  next.splice(Math.max(0, dest), 0, item);
  return next;
}

export function insertionIndex(cards: PlacedFact[], pointerX: number, pointerY: number): number {
  if (!cards.length) return 0;
  let best = 0;
  let bestDist = Infinity;
  cards.forEach((card, index) => {
    const cx = card.x + card.w / 2;
    const cy = card.y + card.h / 2;
    const dist = (cx - pointerX) ** 2 + (cy - pointerY) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      best = index;
    }
  });
  const card = cards[best];
  const before = pointerX < card.x + card.w / 2 || pointerY < card.y;
  const preferVertical =
    Math.abs(pointerY - (card.y + card.h / 2)) > card.h * 0.35 &&
    (pointerX < card.x || pointerX > card.x + card.w);
  if (preferVertical) return pointerY < card.y + card.h / 2 ? best : best + 1;
  return before ? best : best + 1;
}
