import { Composition } from "remotion";
import { Test3D } from "./Test3D";
export const Root = () => (
  <Composition id="Test3D" component={Test3D} width={1080} height={1920} fps={30} durationInFrames={90} />
);
