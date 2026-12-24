import { BranshStranitsa } from "../bransh-stranitsa";
import { verticalMetadata } from "../verticals";

export const metadata = verticalMetadata("schetovodstvo");

export default function SchetovodstvoDemoPage() {
  return <BranshStranitsa slug="schetovodstvo" />;
}
