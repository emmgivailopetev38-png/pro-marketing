import { BranshStranitsa } from "../bransh-stranitsa";
import { verticalMetadata } from "../verticals";

export const metadata = verticalMetadata("transport");

export default function TransportDemoPage() {
  return <BranshStranitsa slug="transport" />;
}
