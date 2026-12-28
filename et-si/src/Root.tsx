import { Composition } from "remotion";
import { DUREE_VIDEO, Video } from "../sujets/gravite-5-secondes/Video";
export const Root = () => <Composition id="Video" component={Video} width={1080} height={1920} fps={30} durationInFrames={Math.round(DUREE_VIDEO * 30)} defaultProps={{ son: false }} />;
