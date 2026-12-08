import { layoutPoster, type PosterLayout } from "./layout";
import type { Fact, NameLetter } from "./types";
import { PRINT_PPI, PRINT_WIDTH_IN } from "./types";

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    if (!url.startsWith("data:")) image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(
    image,
    (image.naturalWidth - sw) / 2,
    (image.naturalHeight - sh) / 2,
    sw,
    sh,
    x,
    y,
    w,
    h
  );
}

function drawCaption(ctx: CanvasRenderingContext2D, card: PosterLayout["cards"][number]) {
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = `400 ${card.fontSize}px Inter, Helvetica, Arial, sans-serif`;
  let y = card.caption.y;
  for (const line of card.lines) {
    let x = card.caption.x;
    for (const token of line) {
      ctx.fillStyle = token.href ? "#0645AD" : "#202122";
      ctx.fillText(token.text, x, y);
      x += token.width;
    }
    y += card.lineHeight;
  }
}

export async function exportPoster(
  facts: Fact[],
  letters: NameLetter[],
  friendName: string,
  type: "png" | "jpeg"
): Promise<void> {
  const width = PRINT_WIDTH_IN * PRINT_PPI;
  const paper = "#f1efea";
  const fontSize = Math.max(12, width * 0.0155);
  await document.fonts.load(`400 ${fontSize}px Inter`);
  await document.fonts.load(`600 ${Math.round(fontSize * 8)}px Inter`);
  await document.fonts.ready;

  const layout = layoutPoster(facts, letters, friendName, width);
  const images = await Promise.all(
    layout.cards
      .filter((card) => card.fact.exportUrl)
      .map(async (card) => ({
        id: card.fact.id,
        image: await loadImage(card.fact.exportUrl),
      }))
  );
  const byId = new Map(images.map((item) => [item.id, item.image]));

  const canvas = document.createElement("canvas");
  canvas.width = layout.width;
  canvas.height = Math.round(layout.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create an export canvas");

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.strokeStyle = "#cdc6ba";
  ctx.lineWidth = Math.max(1, width * 0.0008);
  ctx.setLineDash([ctx.lineWidth * 4, ctx.lineWidth * 3]);
  ctx.fillStyle = "rgba(255,255,255,0.42)";
  ctx.font = `300 ${Math.round(width * 0.012)}px Inter, Helvetica, Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const slot of layout.slots) {
    ctx.fillRect(slot.x, slot.y, slot.w, slot.h);
    ctx.strokeRect(slot.x, slot.y, slot.w, slot.h);
    ctx.fillStyle = "#b9b1a4";
    ctx.fillText("+", slot.x + slot.w / 2, slot.y + slot.h / 2);
    ctx.fillStyle = "rgba(255,255,255,0.42)";
  }
  ctx.restore();

  for (const card of layout.cards) {
    const image = byId.get(card.fact.id);
    if (!card.glyph) {
      ctx.fillStyle = "#F8F9FA";
      ctx.fillRect(card.x, card.y, card.w, card.h);
      ctx.strokeStyle = "#C8CCD1";
      ctx.lineWidth = layout.border;
      ctx.strokeRect(
        card.x + layout.border / 2,
        card.y + layout.border / 2,
        Math.max(1, card.w - layout.border),
        Math.max(1, card.h - layout.border)
      );
    }
    if (image && image.naturalWidth > 0) {
      drawCover(ctx, image, card.image.x, card.image.y, card.image.w, card.image.h);
    } else if (!card.glyph) {
      ctx.fillStyle = "#E5E7EB";
      ctx.fillRect(card.image.x, card.image.y, card.image.w, card.image.h);
    }
    if (card.glyph) {
      if (!image) {
        ctx.fillStyle = "#F8F9FA";
        ctx.fillRect(card.image.x, card.image.y, card.image.w, card.image.h);
        ctx.strokeStyle = "#C8CCD1";
        ctx.lineWidth = layout.border;
        ctx.strokeRect(card.image.x, card.image.y, card.image.w, card.image.h);
      }
      const size = card.image.w * 0.62;
      const cx = card.image.x + card.image.w / 2;
      const cy = card.image.y + card.image.h / 2;
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `600 ${size}px Inter, Helvetica, Arial, sans-serif`;
      if (image) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
        ctx.fillText(card.glyph, cx, cy + size * 0.04);
        ctx.fillStyle = "#FFFFFF";
      } else {
        ctx.fillStyle = "#202122";
      }
      ctx.fillText(card.glyph, cx, cy);
      ctx.restore();
    } else {
      const rule = card.image.y + card.image.h;
      ctx.strokeStyle = "#C8CCD1";
      ctx.lineWidth = layout.border;
      ctx.beginPath();
      ctx.moveTo(card.x, rule);
      ctx.lineTo(card.x + card.w, rule);
      ctx.stroke();
    }
    drawCaption(ctx, card);
  }

  const mime = type === "png" ? "image/png" : "image/jpeg";
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, 0.92));
  if (!blob) throw new Error("Export failed. An image may have blocked canvas access.");
  const stamp = new Date().toISOString().slice(0, 10);
  download(blob, `wiki-collage-${stamp}.${type === "png" ? "png" : "jpg"}`);
}
