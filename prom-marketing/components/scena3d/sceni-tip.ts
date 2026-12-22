import type { ReactNode } from "react";
import type { Snk } from "./maket/chasti";

/** Рамката на архитектурния макет: fw × fh е мястото, което заема на екрана
 *  (в единици на масата), mx/my го центрират, sn са хвърлените сенки. */
export type Maket = { fw: number; fh: number; mx: number; my: number; sn: Snk[] };

/** pw × pd = размерът на масата в пиксели; telo = предметите върху нея */
export type Scena = { pw: number; pd: number; telo: ReactNode; nad?: ReactNode; mk?: Maket };
