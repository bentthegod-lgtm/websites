import { Video } from "@remotion/media";
import React from "react";
import { AbsoluteFill } from "remotion";

type Crop = { x: number; y: number; width: number; height: number };

/**
 * Shows the `crop` rectangle of the source, scaled to cover its parent box
 * (boxWidth x boxHeight) and centered, like `object-fit: cover` on a sub-rectangle.
 */
export const CroppedVideo: React.FC<{
  src: string;
  trimBefore: number;
  sourceWidth: number;
  sourceHeight: number;
  crop: Crop;
  boxWidth: number;
  boxHeight: number;
  muted?: boolean;
  volume?: number | ((f: number) => number);
  style?: React.CSSProperties;
}> = ({
  src,
  trimBefore,
  sourceWidth,
  sourceHeight,
  crop,
  boxWidth,
  boxHeight,
  muted,
  volume,
  style,
}) => {
  const k = Math.max(boxWidth / crop.width, boxHeight / crop.height);
  const left = -crop.x * k + (boxWidth - crop.width * k) / 2;
  const top = -crop.y * k + (boxHeight - crop.height * k) / 2;

  return (
    <AbsoluteFill style={{ overflow: "hidden", ...style }}>
      <Video
        src={src}
        trimBefore={trimBefore}
        muted={muted}
        volume={volume}
        objectFit="fill"
        style={{
          position: "absolute",
          left,
          top,
          width: sourceWidth * k,
          height: sourceHeight * k,
          maxWidth: "none",
        }}
      />
    </AbsoluteFill>
  );
};
