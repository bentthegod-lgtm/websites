import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { CAPTION_FONT, TEXT_FONT } from "../fonts";
import type { CaptionItem, EditConfig, SpeakerStyle } from "../schema";

type Style = EditConfig["captions"]["style"];

const DEFAULT_SPEAKER: SpeakerStyle = {
  pillColor: "#E0262B",
  pillTextColor: "#FFFFFF",
  boxed: true,
  uppercase: false,
};

const stripPunct = (w: string) =>
  w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "").toLowerCase();

/** Splits text into words, coloring *marked* words and words in `highlight`. */
const renderWords = (
  item: CaptionItem,
  uppercase: boolean,
  defaultColor: string,
) => {
  const extra = new Map<string, string>();
  for (const h of item.highlight ?? []) {
    if (typeof h === "string") extra.set(stripPunct(h), defaultColor);
    else extra.set(stripPunct(h.word), h.color);
  }
  const words = item.text.split(/(\s+)/);
  return words.map((token, i) => {
    if (/^\s+$/.test(token) || token === "") return token;
    let word = token;
    let marked = false;
    // *word* (keeps punctuation outside the stars, e.g. *BADGE*.)
    const m = word.match(/^([^*]*)\*([^*]+)\*([^*]*)$/);
    if (m) {
      word = m[1] + m[2] + m[3];
      marked = true;
    }
    const display = uppercase ? word.toUpperCase() : word;
    const color = marked ? defaultColor : extra.get(stripPunct(word));
    if (!color) return <React.Fragment key={i}>{display}</React.Fragment>;
    // Color the letters only, not leading/trailing punctuation.
    const parts = display.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u);
    return (
      <React.Fragment key={i}>
        {parts?.[1]}
        <span style={{ color }}>{parts?.[2] ?? display}</span>
        {parts?.[3]}
      </React.Fragment>
    );
  });
};

/** One caption line. Rendered inside a <Sequence>, so frame 0 = caption start. */
export const Caption: React.FC<{
  item: CaptionItem;
  style: Style;
  speakers: EditConfig["captions"]["speakers"];
}> = ({ item, style, speakers }) => {
  const frame = useCurrentFrame();
  const speaker = item.speaker
    ? { ...DEFAULT_SPEAKER, ...speakers[item.speaker] }
    : null;
  const boxed = speaker?.boxed ?? false;
  const uppercase = speaker ? speaker.uppercase : style.uppercase;

  const pop =
    style.popFrames > 0
      ? interpolate(frame, [0, style.popFrames], [0, 1], {
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.back(1.6)),
        })
      : 1;

  const tag = speaker ? (
    <div
      style={{
        position: "absolute",
        top: -30,
        left: boxed ? 16 : "50%",
        translate: boxed ? undefined : "-50% 0",
        background: speaker.pillColor,
        color: speaker.pillTextColor,
        fontFamily: TEXT_FONT,
        fontWeight: 800,
        fontSize: 26,
        letterSpacing: "0.02em",
        lineHeight: 1,
        padding: "8px 14px",
        borderRadius: 8,
        textTransform: "uppercase",
        whiteSpace: "nowrap",
      }}
    >
      {speaker.label ?? item.speaker}
    </div>
  ) : null;

  const text = renderWords(item, uppercase, style.highlightColor);

  return (
    <div
      style={{
        position: "absolute",
        top: style.top + (speaker ? 30 : 0),
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          position: "relative",
          maxWidth: style.maxWidth,
          scale: String(0.9 + 0.1 * pop),
        }}
      >
        {boxed ? (
          <div
            style={{
              background: "rgba(18,18,20,0.88)",
              borderRadius: 18,
              padding: "20px 30px",
              color: "#FFFFFF",
              fontFamily: TEXT_FONT,
              fontWeight: 600,
              fontSize: style.boxedFontSize,
              lineHeight: 1.25,
              textAlign: "center",
              boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
            }}
          >
            {text}
          </div>
        ) : (
          <div
            style={{
              // Squeeze horizontally for a condensed look; widen the box so
              // wrapping still matches maxWidth after the squeeze.
              width: style.maxWidth / style.condense,
              marginLeft: (style.maxWidth - style.maxWidth / style.condense) / 2,
              scale: `${style.condense} 1`,
              color: style.color,
              fontFamily: CAPTION_FONT,
              fontWeight: style.fontWeight,
              fontSize: style.fontSize,
              lineHeight: 1.08,
              letterSpacing: "-0.01em",
              textAlign: "center",
              WebkitTextStroke:
                style.strokeWidth > 0
                  ? `${style.strokeWidth}px ${style.strokeColor}`
                  : undefined,
              paintOrder: "stroke fill",
              textShadow: style.shadow,
            }}
          >
            {text}
          </div>
        )}
        {tag}
      </div>
    </div>
  );
};
