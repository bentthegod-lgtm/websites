import React from "react";
import { AbsoluteFill } from "remotion";
import { TITLE_FONT } from "../fonts";
import type { EditConfig, PillStyle } from "../schema";

const lineBoxStyle = (s: PillStyle): React.CSSProperties => ({
  background: s.background,
  color: s.color,
  fontSize: s.fontSize,
  fontWeight: s.fontWeight,
  padding: `${s.paddingY}px ${s.paddingX}px`,
  borderRadius: s.radius,
  // Every wrapped line gets its own rounded box (TikTok-style text background).
  boxDecorationBreak: "clone",
  WebkitBoxDecorationBreak: "clone",
});

/** Persistent two-part hook header: white box(es) + red pill underneath. */
export const TitleStack: React.FC<{ title: EditConfig["title"] }> = ({
  title,
}) => {
  const { line1, line2, line1Style, line2Style } = title;
  if (!line1 && !line2) return null;

  // Line height so stacked boxes just touch (content area ~1.15em + padding).
  const line1Height = line1Style.fontSize * 1.15 + line1Style.paddingY * 2 - 2;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: title.top,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: title.gap,
          fontFamily: TITLE_FONT,
          letterSpacing: "-0.01em",
        }}
      >
        {line1 ? (
          <div
            style={{
              maxWidth: title.maxWidth,
              textAlign: "center",
              // Same font size on the wrapper as on the boxes, otherwise the
              // wrapper's own line box adds a gap between stacked lines.
              fontSize: line1Style.fontSize,
              fontWeight: line1Style.fontWeight,
              lineHeight: `${line1Height}px`,
              whiteSpace: "pre-line",
            }}
          >
            <span style={lineBoxStyle(line1Style)}>{line1}</span>
          </div>
        ) : null}
        {line2 ? (
          <div
            style={{
              ...lineBoxStyle(line2Style),
              maxWidth: title.maxWidth,
              textAlign: "center",
              lineHeight: 1.15,
              boxShadow: "0 6px 18px rgba(0,0,0,0.25)",
            }}
          >
            {line2}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
