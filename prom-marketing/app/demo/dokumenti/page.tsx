import { BranshStranitsa } from "../bransh-stranitsa";
import { verticalMetadata } from "../verticals";

export const metadata = verticalMetadata("dokumenti");

export default function DokumentiDemoPage() {
  return <BranshStranitsa slug="dokumenti" />;
}
