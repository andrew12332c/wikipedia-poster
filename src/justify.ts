export type GridItem = {
  id: string;
  /** Width divided by height. */
  aspect: number;
  placeholder?: boolean;
};

export type GridBox = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  placeholder: boolean;
};

type Options = {
  gap: number;
  gapMin: number;
  gapMax: number;
  gutterMin: number;
  gutterMax: number;
  heightWeight: number;
  maxRows: number;
};

const OPTIONS: Options = {
  gap: 0.22,
  gapMin: 0.12,
  gapMax: 0.5,
  gutterMin: 0.06,
  gutterMax: 1.2,
  heightWeight: 3,
  maxRows: 14,
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

type Frame = { colGap: number; rowGap: number; height: number };

/** Ideal shared row height when `k` rows hold every card. */
function gridFrame(count: number, aspectTotal: number, rows: number, width: number, height: number): Frame | null {
  if (rows < 2 || count < rows) return null;
  const heightAt = (colGap: number) => (rows * width - (count - rows) * colGap) / aspectTotal;
  const rowGapAt = (colGap: number) => (height - rows * heightAt(colGap)) / (rows - 1);
  const outside = (gap: number) => Math.max(0, OPTIONS.gapMin - gap, gap - OPTIONS.gapMax);
  let best: (Frame & { cost: number }) | null = null;
  for (let step = 0; step <= 96; step += 1) {
    const colGap = OPTIONS.gutterMin + ((OPTIONS.gutterMax - OPTIONS.gutterMin) * step) / 96;
    const rowGap = rowGapAt(colGap);
    const rowHeight = heightAt(colGap);
    if (rowGap < OPTIONS.gutterMin || rowGap > OPTIONS.gutterMax || rowHeight <= 0) continue;
    const cost =
      (colGap - OPTIONS.gap) ** 2 +
      (rowGap - OPTIONS.gap) ** 2 +
      40 * (outside(colGap) ** 2 + outside(rowGap) ** 2);
    if (!best || cost < best.cost) best = { colGap, rowGap, height: rowHeight, cost };
  }
  return best;
}

function fitRow(count: number, aspectSum: number, frame: Frame, width: number) {
  if (count <= 1) {
    const height = width / aspectSum;
    return { height, gap: 0, cost: OPTIONS.heightWeight * (height - frame.height) ** 2 };
  }
  const gap = clamp((width - frame.height * aspectSum) / (count - 1), OPTIONS.gutterMin, OPTIONS.gutterMax);
  const height = (width - (count - 1) * gap) / aspectSum;
  return {
    height,
    gap,
    cost: (count - 1) * (gap - frame.colGap) ** 2 + OPTIONS.heightWeight * (height - frame.height) ** 2,
  };
}

function partitionRows(count: number, rows: number, prefix: number[], frame: Frame, width: number) {
  const cost = Array.from({ length: rows + 1 }, () => new Float64Array(count + 1).fill(Infinity));
  const cut = Array.from({ length: rows + 1 }, () => new Int32Array(count + 1));
  cost[0][0] = 0;
  for (let row = 1; row <= rows; row += 1) {
    for (let end = row; end <= count - (rows - row); end += 1) {
      for (let start = row - 1; start < end; start += 1) {
        const prev = cost[row - 1][start];
        if (prev === Infinity) continue;
        const value = prev + fitRow(end - start, prefix[end] - prefix[start], frame, width).cost;
        if (value < cost[row][end]) {
          cost[row][end] = value;
          cut[row][end] = start;
        }
      }
    }
  }
  if (cost[rows][count] === Infinity) return null;
  const ranges: [number, number][] = [];
  for (let row = rows, end = count; row > 0; row -= 1) {
    const start = cut[row][end];
    ranges.unshift([start, end]);
    end = start;
  }
  return ranges;
}

function rowRange(count: number, aspectTotal: number, width: number, height: number) {
  const estimate = Math.round(Math.sqrt((height * aspectTotal) / width));
  return [Math.max(2, estimate - 2), Math.min(count, OPTIONS.maxRows, estimate + 2)] as const;
}

/** Stretch each row to the content width and let the vertical gaps take the leftover. */
function placeRows(items: GridItem[], ranges: [number, number][], prefix: number[], width: number, height: number): GridBox[] {
  const rows = ranges.map(([start, end]) => ({
    start,
    end,
    count: end - start,
    aspectSum: prefix[end] - prefix[start],
  }));
  const heightsAt = (colGap: number) =>
    rows.map((row) => (width - Math.max(0, row.count - 1) * (row.count > 1 ? colGap : 0)) / row.aspectSum);
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
  const rowGaps = Math.max(0, rows.length - 1);
  let colGap = OPTIONS.gutterMin;
  let heights = heightsAt(colGap);
  let block = sum(heights) + rowGaps * colGap;
  if (block > height && rowGaps > 0) {
    const fits = (gap: number) => sum(heightsAt(gap)) + rowGaps * OPTIONS.gutterMin <= height;
    if (fits(OPTIONS.gutterMax)) {
      let lo = OPTIONS.gutterMin;
      let hi = OPTIONS.gutterMax;
      for (let step = 0; step < 48; step += 1) {
        const mid = (lo + hi) / 2;
        if (fits(mid)) hi = mid;
        else lo = mid;
      }
      colGap = hi;
    } else colGap = OPTIONS.gutterMax;
    heights = heightsAt(colGap);
    block = sum(heights) + rowGaps * OPTIONS.gutterMin;
  }
  let rowGap = rowGaps ? OPTIONS.gutterMin : 0;
  let scale = 1;
  if (block > height && block > 0) {
    scale = height / block;
    heights = heights.map((value) => value * scale);
    colGap *= scale;
    rowGap *= scale;
  } else if (rowGaps > 0 && block < height) {
    rowGap = (height - sum(heights)) / rowGaps;
  }
  const boxes: GridBox[] = [];
  let y = (height - (sum(heights) + rowGaps * rowGap)) / 2;
  rows.forEach((row, index) => {
    const rowHeight = heights[index];
    const gap = row.count > 1 ? colGap : 0;
    let x = (width - (row.aspectSum * rowHeight + gap * Math.max(0, row.count - 1))) / 2;
    for (const item of items.slice(row.start, row.end)) {
      const boxWidth = rowHeight * item.aspect;
      boxes.push({
        id: item.id,
        x,
        y,
        w: boxWidth,
        h: rowHeight,
        placeholder: Boolean(item.placeholder),
      });
      x += boxWidth + gap;
    }
    y += rowHeight + rowGap;
  });
  return boxes;
}

function scoreRanges(ranges: [number, number][], prefix: number[], frame: Frame, width: number, height: number) {
  const rows = ranges.map(([start, end]) => ({
    count: end - start,
    aspectSum: prefix[end] - prefix[start],
  }));
  const fitted = rows.map((row) => fitRow(row.count, row.aspectSum, frame, width));
  const heights = fitted.map((row) => row.height);
  const rowGap = rows.length > 1 ? (height - heights.reduce((sum, value) => sum + value, 0)) / (rows.length - 1) : 0;
  const gutters = fitted.flatMap((row, index) => Array(Math.max(0, rows[index].count - 1)).fill(row.gap));
  if (rows.length > 1) gutters.push(rowGap);
  const mean = gutters.length ? gutters.reduce((sum, gap) => sum + gap, 0) / gutters.length : OPTIONS.gap;
  const spread = gutters.length
    ? Math.sqrt(gutters.reduce((sum, gap) => sum + (gap - mean) ** 2, 0) / gutters.length)
    : 0;
  const ratio = Math.max(...heights) / Math.min(...heights);
  const misfit = Math.abs(heights.reduce((sum, value) => sum + value, 0) + Math.max(0, rows.length - 1) * rowGap - height);
  return -(8 * spread + Math.abs(mean - OPTIONS.gap) + 2 * (ratio - 1) + 20 * misfit);
}

/**
 * Pack cards into a rectangle the way a print sheet does:
 * rows share a height, each photo keeps its shape, and the rows fill the sheet.
 * `width` and `height` are the content box, in the same units as the returned boxes.
 */
export function justifyBoxes(items: GridItem[], width: number, height: number): GridBox[] {
  const count = items.length;
  if (!count || width < 1 || height < 1) return [];
  const prefix = [0];
  for (const item of items) prefix.push(prefix[prefix.length - 1] + item.aspect);
  const aspectTotal = prefix[count];
  if (count === 1) {
    return placeRows(items, [[0, 1]], prefix, width, height);
  }
  const [lowest, highest] = rowRange(count, aspectTotal, width, height);
  let best: { ranges: [number, number][]; score: number } | null = null;
  for (let rows = lowest; rows <= highest; rows += 1) {
    const frame = gridFrame(count, aspectTotal, rows, width, height);
    if (!frame) continue;
    const ranges = partitionRows(count, rows, prefix, frame, width);
    if (!ranges) continue;
    const score = scoreRanges(ranges, prefix, frame, width, height);
    if (!best || score > best.score) best = { ranges, score };
  }
  const rows = Math.max(1, Math.min(count, Math.round(Math.sqrt(count))));
  const ranges =
    best?.ranges ??
    Array.from(
      { length: rows },
      (_, row) =>
        [Math.round((row * count) / rows), Math.round(((row + 1) * count) / rows)] as [number, number]
    );
  return placeRows(items, ranges, prefix, width, height);
}
