import { Composition } from "remotion";
import sample from "../projects/sample.json";
import { configSchema } from "./schema";
import {
  FPS,
  HEIGHT,
  ShortFormEdit,
  WIDTH,
  calculateMetadata,
} from "./ShortFormEdit";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="ShortFormEdit"
      component={ShortFormEdit}
      schema={configSchema}
      defaultProps={configSchema.parse(sample)}
      calculateMetadata={calculateMetadata}
      // Replaced by calculateMetadata from the cut list / clip length.
      durationInFrames={FPS * 10}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  );
};
