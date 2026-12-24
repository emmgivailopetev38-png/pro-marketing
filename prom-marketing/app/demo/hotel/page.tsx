import { BranshStranitsa } from "../bransh-stranitsa";
import { verticalMetadata } from "../verticals";

export const metadata = verticalMetadata("hotel");

export default function HotelDemoPage() {
  return <BranshStranitsa slug="hotel" />;
}
