import { useEffect, useMemo, useRef, useState } from "react";
import { captionText, parseMarkup } from "./caption";
import { curatedFacts } from "./data/curated";
import { exportPoster } from "./exportPoster";
import { insertionIndex, layoutPoster, moveItem, type PosterLayout } from "./layout";
import { fileToImage } from "./media";
import {
  MAX_FACTS,
  MIN_FACTS,
  PRINT_HEIGHT_IN,
  PRINT_PPI,
  PRINT_WIDTH_IN,
  type Fact,
  type NameLetter,
} from "./types";
import { searchWikipedia } from "./wiki";

type Tab = "curated" | "live" | "custom";
type Draft = { url: string; width: number; height: number };

function matches(fact: Fact, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return `${fact.title} ${captionText(fact.caption)}`.toLowerCase().includes(needle);
}

function shuffle<T>(list: T[]): T[] {
  const next = list.slice();
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [next[index], next[swap]] = [next[swap], next[index]];
  }
  return next;
}

function fitPaperWidth(boxW: number, boxH: number, aspect: number) {
  const pad = 32;
  const availW = boxW - pad * 2;
  const availH = boxH - pad * 2;
  if (availW < 80 || availH < 80 || aspect <= 0) return 0;
  return Math.floor(Math.min(availW, availH / aspect));
}

function lettersIn(name: string): string[] {
  return [...name].filter((char) => /[A-Za-z0-9'’-]/u.test(char));
}

function syncLetters(name: string, prev: NameLetter[]): NameLetter[] {
  const pool = prev.slice();
  return lettersIn(name).map((char) => {
    const match = pool.findIndex((item) => item.char.toLowerCase() === char.toLowerCase());
    if (match >= 0) {
      const [kept] = pool.splice(match, 1);
      return { ...kept, char: char.toUpperCase() };
    }
    return { id: `letter-${crypto.randomUUID()}`, char: char.toUpperCase(), caption: "" };
  });
}

function LinkIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M14 3h7v7h-2V6.41l-9.29 9.3-1.42-1.42L17.59 5H14V3z" />
      <path fill="currentColor" d="M5 5h7v2H7v10h10v-5h2v7H5V5z" />
    </svg>
  );
}

function CaptionText({ parts }: { parts: Fact["caption"] }) {
  return (
    <>
      {parts.map((part, index) =>
        part.href ? (
          <span className="wikilink" key={index}>
            {part.text}
          </span>
        ) : (
          <span key={index}>{part.text}</span>
        )
      )}
    </>
  );
}

export function App() {
  const [friendName, setFriendName] = useState("");
  const [letters, setLetters] = useState<NameLetter[]>([]);
  const [activeLetter, setActiveLetter] = useState<string | null>(null);
  const [selected, setSelected] = useState<Fact[]>([]);
  const [tab, setTab] = useState<Tab>("curated");
  const [query, setQuery] = useState("");
  const [liveFacts, setLiveFacts] = useState<Fact[]>([]);
  const [liveStatus, setLiveStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [customFacts, setCustomFacts] = useState<Fact[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [draftCaption, setDraftCaption] = useState("");
  const [exporting, setExporting] = useState<"png" | "jpeg" | null>(null);
  const [notice, setNotice] = useState("");
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [fontEpoch, setFontEpoch] = useState(0);
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const posterRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const letterFileRef = useRef<HTMLInputElement>(null);
  const noticeTimer = useRef<number | null>(null);
  const layoutRef = useRef<PosterLayout | null>(null);

  const pageAspect = PRINT_HEIGHT_IN / PRINT_WIDTH_IN;
  const width = fitPaperWidth(box.w, box.h, pageAspect);
  const layout = useMemo(
    () => (width ? layoutPoster(selected, letters, friendName, width) : null),
    [selected, letters, friendName, width, fontEpoch]
  );
  layoutRef.current = layout;

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const measure = () => {
      const rect = node.getBoundingClientRect();
      setBox((prev) => (prev.w === rect.width && prev.h === rect.height ? prev : { w: rect.width, h: rect.height }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    const frame = requestAnimationFrame(measure);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    let live = true;
    document.fonts.ready.then(() => {
      if (live) setFontEpoch(1);
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (tab !== "live") return;
    const q = query.trim();
    if (q.length < 2) {
      setLiveFacts([]);
      setLiveStatus("idle");
      return;
    }
    const controller = new AbortController();
    setLiveStatus("loading");
    const timer = window.setTimeout(() => {
      searchWikipedia(q, controller.signal)
        .then((facts) => {
          setLiveFacts(facts);
          setLiveStatus("done");
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          console.error(error);
          setLiveStatus("error");
        });
    }, 420);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, tab]);

  function flash(message: string) {
    setNotice(message);
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 2600);
  }

  function toggle(fact: Fact) {
    const exists = selected.some((item) => item.id === fact.id);
    if (!exists && selected.length >= MAX_FACTS) {
      flash(`This poster holds ${MAX_FACTS} facts.`);
      return;
    }
    setSelected((list) => (exists ? list.filter((item) => item.id !== fact.id) : [...list, fact]));
  }

  function fillToMax() {
    setSelected((current) => {
      const need = MAX_FACTS - current.length;
      if (need <= 0) return current;
      const have = new Set(current.map((fact) => fact.id));
      const visible =
        tab === "live"
          ? liveFacts
          : tab === "custom"
            ? customFacts.filter((fact) => matches(fact, query))
            : curatedFacts.filter((fact) => matches(fact, query));
      const rest = [...curatedFacts, ...liveFacts, ...customFacts];
      const pool: Fact[] = [];
      const seen = new Set<string>();
      for (const fact of [...visible, ...rest]) {
        if (have.has(fact.id) || seen.has(fact.id)) continue;
        seen.add(fact.id);
        pool.push(fact);
      }
      return [...current, ...shuffle(pool).slice(0, need)];
    });
  }

  async function useFile(file: File) {
    if (!file.type.startsWith("image/")) {
      flash("Choose an image file.");
      return;
    }
    try {
      setDraft(await fileToImage(file));
    } catch {
      flash("Couldn't read that image.");
    }
  }

  function addCustom() {
    if (!draft || !draftCaption.trim()) return;
    const caption = parseMarkup(draftCaption);
    if (!caption.length) return;
    const fact: Fact = {
      id: `custom-${crypto.randomUUID()}`,
      title: captionText(caption).slice(0, 80) || "Custom card",
      pageUrl: caption.find((part) => part.href)?.href || "",
      imageUrl: draft.url,
      exportUrl: draft.url,
      width: draft.width,
      height: draft.height,
      caption,
    };
    setCustomFacts((list) => [fact, ...list]);
    if (selected.length >= MAX_FACTS) flash("Card saved in the bank. The poster is full.");
    else setSelected((list) => [...list, fact]);
    setDraft(null);
    setDraftCaption("");
  }

  function onNameChange(value: string) {
    const cleaned = value.replace(/[^A-Za-z0-9'’\-\s]/g, "").slice(0, 18);
    const next = syncLetters(cleaned, letters);
    setFriendName(cleaned);
    setLetters(next);
    setActiveLetter((current) => (next.some((letter) => letter.id === current) ? current : next[0]?.id ?? null));
  }

  async function onLetterPhoto(file: File) {
    if (!file.type.startsWith("image/") || !activeLetter) {
      flash("Choose an image file.");
      return;
    }
    try {
      const image = await fileToImage(file);
      setLetters((list) =>
        list.map((letter) => (letter.id === activeLetter ? { ...letter, imageUrl: image.url } : letter))
      );
    } catch {
      flash("Couldn't read that image.");
    }
  }

  async function onExport(type: "png" | "jpeg") {
    if ((!selected.length && !letters.length) || exporting) return;
    setExporting(type);
    setNotice("");
    try {
      await exportPoster(
        selected,
        letters,
        friendName,
        type
      );
    } catch (error) {
      flash(error instanceof Error ? error.message : "Export failed.");
    } finally {
      setExporting(null);
    }
  }

  function onCardPointerDown(event: React.PointerEvent, index: number, factId: string) {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest("[data-link], .remove")) return;
    event.preventDefault();
    const startX = event.clientX;
    const startY = event.clientY;
    const dragState = { from: index, over: index, moved: false };

    const move = (ev: PointerEvent) => {
      if (!dragState.moved && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 5) {
        dragState.moved = true;
      }
      if (!dragState.moved) return;
      const poster = posterRef.current;
      const current = layoutRef.current;
      if (!poster || !current) return;
      const rect = poster.getBoundingClientRect();
      const scaleX = current.width / rect.width;
      const scaleY = current.height / rect.height;
      dragState.over = insertionIndex(
        current.cards.filter((card) => !card.glyph),
        (ev.clientX - rect.left) * scaleX,
        (ev.clientY - rect.top) * scaleY
      );
      setDrag({ from: dragState.from, over: dragState.over });
    };

    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setDrag(null);
      if (!dragState.moved) {
        setSelected((list) => list.filter((fact) => fact.id !== factId));
        return;
      }
      setSelected((list) => moveItem(list, dragState.from, dragState.over));
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  const slot = new Map(selected.map((fact, index) => [fact.id, index]));
  const feed =
    tab === "curated"
      ? curatedFacts.filter((fact) => matches(fact, query))
      : tab === "live"
        ? liveFacts
        : customFacts.filter((fact) => matches(fact, query));

  const liveMessage =
    query.trim().length < 2
      ? "Search Wikipedia for any topic."
      : liveStatus === "error"
        ? "Wikipedia didn't respond. Try again."
        : liveStatus === "done"
          ? liveFacts.length
            ? `${liveFacts.length} illustrated articles`
            : "No illustrated articles for that search."
          : "Searching Wikipedia…";

  const exportW = PRINT_WIDTH_IN * PRINT_PPI;
  const exportH = PRINT_HEIGHT_IN * PRINT_PPI;
  const active = letters.find((letter) => letter.id === activeLetter) ?? null;
  const showBar = drag && drag.over !== drag.from && drag.over !== drag.from + 1;
  const bar = showBar && layout ? barGeometry(layout, drag.over, 8) : null;
  const missing = Math.max(0, MIN_FACTS - selected.length);
  const countLabel =
    missing > 0 ? `${selected.length} of ${MIN_FACTS} minimum` : `${selected.length} / ${MAX_FACTS} facts`;

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <h1>Custom Wiki Print</h1>
          <p className="price-meta">
            <span>17″ × 22″</span>
            <span aria-hidden="true">·</span>
            <span>
              {exportW.toLocaleString()} × {exportH.toLocaleString()} px
            </span>
          </p>
        </div>
        <div className="tools">
          <button type="button" className="pill" onClick={fillToMax} disabled={selected.length >= MAX_FACTS}>
            Fill to {MAX_FACTS}
          </button>
          <button type="button" className="pill" onClick={() => setSelected((list) => shuffle(list))} disabled={selected.length < 2}>
            Shuffle
          </button>
          <button type="button" className="pill" onClick={() => setSelected([])} disabled={!selected.length}>
            Clear
          </button>
          <button
            type="button"
            className="cta"
            disabled={missing > 0 || !!exporting}
            onClick={() => onExport("png")}
          >
            {missing > 0 ? `Add ${missing} more facts (${selected.length}/${MIN_FACTS})` : exporting === "png" ? "Rendering…" : "Export PNG"}
          </button>
          <button type="button" className="pill" disabled={missing > 0 || !!exporting} onClick={() => onExport("jpeg")}>
            {exporting === "jpeg" ? "Rendering…" : "JPEG"}
          </button>
        </div>
      </header>

      <div className="workspace">
        <section className="studio" aria-label="Poster canvas">
          <div className="stage" ref={stageRef}>
            {layout && (
              <div
                className="paper"
                ref={posterRef}
                style={{ width: layout.width, height: layout.height }}
              >
                {layout.slots.map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    className="paper-slot"
                    style={{ left: slot.x, top: slot.y, width: slot.w, height: slot.h }}
                    aria-label="Add a fact"
                    onClick={() => searchRef.current?.focus()}
                  />
                ))}
                {layout.cards.map((card) => {
                  const factIndex = selected.findIndex((fact) => fact.id === card.fact.id);
                  return (
                  <article
                    key={card.fact.id}
                    className={
                      card.glyph
                        ? "poster-card is-letter"
                        : drag?.from === factIndex
                          ? "poster-card is-photo is-dragging"
                          : "poster-card is-photo"
                    }
                    style={{
                      left: card.x,
                      top: card.y,
                      width: card.w,
                      height: card.h,
                      ["--photo-end" as string]: `${card.image.y - card.y + card.image.h}px`,
                    }}
                    onPointerDown={
                      card.glyph ? undefined : (event) => onCardPointerDown(event, factIndex, card.fact.id)
                    }
                    onClick={card.glyph ? () => setActiveLetter(card.fact.id) : undefined}
                    title={card.glyph ? `Edit the letter ${card.glyph}` : "Drag to reorder, click to remove"}
                  >
                    {card.fact.imageUrl ? (
                    <img
                      src={card.fact.imageUrl}
                      alt=""
                      draggable={false}
                      style={{
                        left: card.image.x - card.x,
                        top: card.image.y - card.y,
                        width: card.image.w,
                        height: card.image.h,
                      }}
                    />
                    ) : null}
                    {card.glyph && (
                      <span
                        className={card.fact.imageUrl ? "glyph on-photo" : "glyph"}
                        style={{
                          left: card.image.x - card.x,
                          top: card.image.y - card.y,
                          width: card.image.w,
                          height: card.image.h,
                          fontSize: card.image.w * 0.62,
                        }}
                      >
                        {card.glyph}
                      </span>
                    )}
                    <div
                      className="poster-caption"
                      style={{
                        left: card.caption.x - card.x,
                        top: card.caption.y - card.y,
                        width: card.caption.w,
                        height: card.caption.h,
                        fontSize: card.fontSize,
                        lineHeight: `${card.lineHeight}px`,
                      }}
                    >
                      {card.lines.map((line, lineIndex) => (
                        <div className="poster-line" key={lineIndex} style={{ height: card.lineHeight }}>
                          {line.map((token, tokenIndex) => (
                            <span key={tokenIndex} className={token.href ? "wikilink" : undefined}>
                              {token.text}
                            </span>
                          ))}
                        </div>
                      ))}
                    </div>
                    {!card.glyph && (
                    <button
                      type="button"
                      className="remove"
                      aria-label={`Remove ${card.fact.title}`}
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={() => setSelected((list) => list.filter((fact) => fact.id !== card.fact.id))}
                    >
                      ×
                    </button>
                    )}
                    {card.fact.pageUrl && (
                      <a
                        data-link
                        className="src"
                        href={card.fact.pageUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${card.fact.title} on Wikipedia`}
                      >
                        <LinkIcon />
                      </a>
                    )}
                    <span
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        inset: 0,
                        boxShadow: `inset 0 0 0 ${layout.border}px #C8CCD1`,
                        pointerEvents: "none",
                      }}
                    />
                  </article>
                  );
                })}
                {bar && <div className="insert-bar" style={bar} />}
              </div>
            )}
          </div>
          <div className="name-bar">
            <label className="name-field">
              Center name
              <input
                type="text"
                value={friendName}
                maxLength={18}
                placeholder="Their name"
                aria-label="Name spelled in the center"
                onChange={(event) => onNameChange(event.target.value)}
              />
            </label>
            {letters.map((letter) => (
              <button
                key={letter.id}
                type="button"
                className={
                  letter.id === activeLetter
                    ? letter.imageUrl
                      ? "letter-chip is-on has-photo"
                      : "letter-chip is-on"
                    : letter.imageUrl
                      ? "letter-chip has-photo"
                      : "letter-chip"
                }
                aria-pressed={letter.id === activeLetter}
                aria-label={`Letter ${letter.char}`}
                onClick={() => setActiveLetter(letter.id)}
              >
                {letter.imageUrl ? <img src={letter.imageUrl} alt="" /> : null}
                <span>{letter.char}</span>
              </button>
            ))}
            {active && (
              <>
                <label className="name-field letter-fact">
                  Fact for {active.char}
                  <input
                    type="text"
                    value={active.caption}
                    maxLength={90}
                    placeholder="Something you associate with them"
                    aria-label={`Fact for the letter ${active.char}`}
                    onChange={(event) =>
                      setLetters((list) =>
                        list.map((letter) =>
                          letter.id === active.id ? { ...letter, caption: event.target.value } : letter
                        )
                      )
                    }
                  />
                </label>
                <button type="button" className="btn" onClick={() => letterFileRef.current?.click()}>
                  {active.imageUrl ? "Change photo" : "Add photo"}
                </button>
              </>
            )}
            <input
              ref={letterFileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void onLetterPhoto(file);
              }}
            />
          </div>
          {notice && (
            <p className="notice" aria-live="polite">
              {notice}
            </p>
          )}
        </section>

        <aside className="bank">
          <div className="bank-head">
            <span className="kicker">Fact Bank</span>
            <span className="count">{countLabel}</span>
            <span className="catalog">{curatedFacts.length.toLocaleString()} facts</span>
          </div>
          <div className="tabs" role="tablist">
            {(
              [
                ["curated", "Curated Oddities"],
                ["live", "Live Wikipedia Search"],
                ["custom", "Custom Card"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="tab"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="search-wrap">
            <input
              ref={searchRef}
              className="search"
              value={query}
              placeholder="Search any fact or subject"
              aria-label="Search any fact or subject"
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="bank-scroll">
            {tab === "live" && <p className="status">{liveMessage}</p>}
            {tab === "curated" && query.trim() && (
              <p className="status">{feed.length ? `${feed.length} matches` : "No matching facts."}</p>
            )}
            {tab === "custom" && (
              <form
                className="composer"
                onSubmit={(event) => {
                  event.preventDefault();
                  addCustom();
                }}
              >
                <button
                  type="button"
                  className="drop"
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    const file = event.dataTransfer.files?.[0];
                    if (file) void useFile(file);
                  }}
                >
                  {draft ? <img src={draft.url} alt="" /> : "Drop an image, or browse"}
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void useFile(file);
                    event.target.value = "";
                  }}
                />
                <textarea
                  value={draftCaption}
                  maxLength={280}
                  placeholder="Caption in the Wikipedia thumbnail style"
                  aria-label="Custom caption"
                  onChange={(event) => setDraftCaption(event.target.value)}
                />
                {draftCaption.trim() && (
                  <p className="preview bank-cap">
                    <CaptionText parts={parseMarkup(draftCaption)} />
                  </p>
                )}
                <button type="submit" className="btn primary" disabled={!draft || !draftCaption.trim()}>
                  Add card
                </button>
                <p className="hint">
                  Wrap a phrase in [[double brackets]] for a blue wiki-link. Use [[Article title|label]] to choose the visible words.
                </p>
              </form>
            )}
            <div className="feed">
              {feed.map((fact) => {
                const index = slot.get(fact.id);
                return (
                  <article
                    key={fact.id}
                    className={index === undefined ? "fact" : "fact is-on"}
                    role="button"
                    tabIndex={0}
                    onClick={() => toggle(fact)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        toggle(fact);
                      }
                    }}
                  >
                    {index !== undefined && <span className="badge">{index + 1}</span>}
                    <div className="thumb" style={{ aspectRatio: `${fact.width} / ${fact.height}` }}>
                      <img src={fact.imageUrl} alt="" draggable={false} />
                    </div>
                    <p className="bank-cap">
                      <CaptionText parts={fact.caption} />
                    </p>
                    {fact.pageUrl && (
                      <a
                        data-link
                        className="src"
                        href={fact.pageUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${fact.title} on Wikipedia`}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <LinkIcon />
                      </a>
                    )}
                  </article>
                );
              })}
            </div>
            <p className="credit">Images and captions from English Wikipedia and Wikimedia Commons.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function barGeometry(layout: PosterLayout, over: number, gapPx: number) {
  const cards = layout.cards.filter((card) => !card.glyph);
  if (!cards.length) return null;
  if (over >= cards.length) {
    const last = cards[cards.length - 1];
    return { left: last.x + last.w + gapPx / 2, top: last.y, height: last.h };
  }
  const card = cards[over];
  return { left: Math.max(2, card.x - gapPx / 2), top: card.y, height: card.h };
}
