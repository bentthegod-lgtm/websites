import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Inter (SIL Open Font License, see public/fonts/LICENSE-Inter.txt).
// "Inter Display" (tighter, punchier) for the title and uppercase captions,
// "Inter" for the sentence-case boxed captions and speaker tags.
const fonts = [
  { family: "Inter", file: "Inter-SemiBold.woff2", weight: "600" },
  { family: "Inter", file: "Inter-Bold.woff2", weight: "700" },
  { family: "Inter", file: "Inter-ExtraBold.woff2", weight: "800" },
  { family: "Inter", file: "Inter-Black.woff2", weight: "900" },
  { family: "Inter Display", file: "InterDisplay-Bold.woff2", weight: "700" },
  { family: "Inter Display", file: "InterDisplay-ExtraBold.woff2", weight: "800" },
  { family: "Inter Display", file: "InterDisplay-Black.woff2", weight: "900" },
];

export const fontsReady = Promise.all(
  fonts.map((f) =>
    loadFont({
      family: f.family,
      url: staticFile(`fonts/${f.file}`),
      weight: f.weight,
      format: "woff2",
    }),
  ),
);

export const TITLE_FONT = "'Inter Display', Inter, sans-serif";
export const CAPTION_FONT = "'Inter Display', Inter, sans-serif";
export const TEXT_FONT = "Inter, sans-serif";
