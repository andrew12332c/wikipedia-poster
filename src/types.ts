export type CaptionPart = {
  text: string;
  href?: string;
};

export type Fact = {
  id: string;
  title: string;
  pageUrl: string;
  imageUrl: string;
  exportUrl: string;
  width: number;
  height: number;
  caption: CaptionPart[];
};

export type Orientation = "landscape" | "portrait";

export type PrintSizeId = "11x14" | "12x18" | "16x20" | "20x30" | "24x36";

/** Inches, short side first, as listed by the print shop. */
export const PRINT_SIZES: { id: PrintSizeId; short: number; long: number; sameDay: boolean }[] = [
  { id: "11x14", short: 11, long: 14, sameDay: true },
  { id: "12x18", short: 12, long: 18, sameDay: false },
  { id: "16x20", short: 16, long: 20, sameDay: true },
  { id: "20x30", short: 20, long: 30, sameDay: true },
  { id: "24x36", short: 24, long: 36, sameDay: true },
];

export const PRINT_PPI = 150;

export function printFrame(id: PrintSizeId, orientation: Orientation) {
  const size = PRINT_SIZES.find((item) => item.id === id) ?? PRINT_SIZES[2];
  const widthIn = orientation === "landscape" ? size.long : size.short;
  const heightIn = orientation === "landscape" ? size.short : size.long;
  return {
    width: widthIn * PRINT_PPI,
    height: heightIn * PRINT_PPI,
    aspect: heightIn / widthIn,
    label: `${size.short}×${size.long}`,
  };
}

/** How fact cards in the same row share width and height. */
export type SizeMode = "even" | "varied" | "length";

export type NameLetter = {
  id: string;
  char: string;
  imageUrl?: string;
  caption: string;
};

export type PaperColor = "#FFFFFF" | "#F5F3EE" | "#111111";

export const PRINT_WIDTH_IN = 17;
export const PRINT_HEIGHT_IN = 22;
export const MIN_FACTS = 20;
export const SLOT_COUNT = 30;
export const MAX_FACTS = 30;

export const PAPERS: { color: PaperColor; label: string }[] = [
  { color: "#FFFFFF", label: "White" },
  { color: "#F5F3EE", label: "Natural" },
  { color: "#111111", label: "Black" },
];
