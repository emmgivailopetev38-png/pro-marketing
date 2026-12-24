import { BranshStranitsa } from "../bransh-stranitsa";
import { verticalMetadata } from "../verticals";

export const metadata = verticalMetadata("ohrana");

export default function OhranaDemoPage() {
  return <BranshStranitsa slug="ohrana" />;
}
