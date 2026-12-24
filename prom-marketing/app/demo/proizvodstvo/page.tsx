import { BranshStranitsa } from "../bransh-stranitsa";
import { verticalMetadata } from "../verticals";

export const metadata = verticalMetadata("proizvodstvo");

export default function ProizvodstvoDemoPage() {
  return <BranshStranitsa slug="proizvodstvo" />;
}
