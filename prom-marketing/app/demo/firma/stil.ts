import osnova from "./osnova.module.css";
import stapki from "./stapki.module.css";

/* Двата CSS модула като един обект, за да са файловете под ~350 реда. */
const st: Record<string, string> = { ...osnova, ...stapki };
export default st;
