import { Composition } from "remotion";
import { DUREE_VIDEO, Video } from "../sujets/apesanteur-60-secondes/Video";
export const Root = () => <><Composition id="Video" component={Video} width={1080} height={1920} fps={30} durationInFrames={Math.round(DUREE_VIDEO * 30)} defaultProps={{ son: false }} /><Composition id="Apercu" component={Video} width={1080} height={1920} fps={10} durationInFrames={Math.round(DUREE_VIDEO * 10)} defaultProps={{ son: false }} /></>;
