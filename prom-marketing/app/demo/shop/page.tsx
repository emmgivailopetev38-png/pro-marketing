import { BranshStranitsa } from "../bransh-stranitsa";
import { verticalMetadata } from "../verticals";

export const metadata = verticalMetadata("shop");

export default function ShopDemoPage() {
  return <BranshStranitsa slug="shop" />;
}
