"use client";

import { useState } from "react";
import { Zali } from "../../imoti/hotel/_sait/Zali";
import type { ZalaKey } from "../../imoti/hotel/_zali3d/tipove";

/* Залите на примерния хотел: изборът на зала, подредба, гости и екстри, 3D-то и заявката.
   Същият модул като в /demo/imoti/hotel, тук сам на страницата. Заявката е симулация. */
export function HotelZali() {
  const [zala, setZala] = useState<ZalaKey>("evropa");
  const [vlez, setVlez] = useState(0);
  return <Zali zala={zala} setZala={setZala} vlez={vlez} setVlez={setVlez} />;
}
