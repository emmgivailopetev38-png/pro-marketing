import type { ReactNode } from "react";

/** pw × pd = размерът на масата в пиксели; telo = предметите върху нея */
export type Scena = { pw: number; pd: number; telo: ReactNode; nad?: ReactNode };
