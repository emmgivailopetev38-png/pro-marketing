import { BranshStranitsa } from "../bransh-stranitsa";
import { verticalMetadata } from "../verticals";

export const metadata = verticalMetadata("reciklirane");

export default function RecikliraneDemoPage() {
  return <BranshStranitsa slug="reciklirane" />;
}
