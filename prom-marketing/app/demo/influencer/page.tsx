import { BranshStranitsa } from "../bransh-stranitsa";
import { verticalMetadata } from "../verticals";

export const metadata = verticalMetadata("influencer");

export default function InfluencerDemoPage() {
  return <BranshStranitsa slug="influencer" />;
}
