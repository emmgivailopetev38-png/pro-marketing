import { BranshStranitsa } from "../bransh-stranitsa";
import { verticalMetadata } from "../verticals";

export const metadata = verticalMetadata("b2b");

export default function B2BDemoPage() {
  return <BranshStranitsa slug="b2b" />;
}
