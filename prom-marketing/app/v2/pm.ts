import "./v2-design.css";
import "./zeleno.css";
import "./zeleno-fin.css";
import "./zhivo.css";
import "./vatreshni.css";
import "./ritam.css";
import { commissionerPm, montserratPm } from "./shrift";

/* 22.12.2026 — една визия за целия сайт (Ивайло: „виж целия ми вебсайт… всяка една секция“).
   Началната мина в зелената гама на 20.12, а вътрешните страници останаха в старата
   тъмносиня: човек натискаше „Услуги“ и попадаше сякаш в друг сайт.

   Обвивка на вътрешна страница:
     <div data-v2 className={PM_KLAS}> <NavbarV2 light /> … <FooterV2 light /> </div>
   Цветовете идват от v2 токените, пренасочени в zeleno.css; вътрешните допълнения са
   във vatreshni.css. Без твърди тъмни цветове в самите страници. */
export const PM_KLAS = `v2-scope pm-zeleno pm-vatreshna ${montserratPm.variable} ${commissionerPm.variable}`;
