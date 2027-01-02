import { Composition, registerRoot } from "remotion";
import { SPEC } from "./style/spec";
import { StyleLab } from "./StyleLab";

const { width, height, fps } = SPEC.video;
registerRoot(() => (
  <>
    <Composition id="StyleLab" component={StyleLab} width={width} height={height} fps={fps} durationInFrames={90} />
  </>
));
