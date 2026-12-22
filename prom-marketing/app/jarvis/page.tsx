import { PM_KLAS } from "@/app/v2/pm";
import dynamic from "next/dynamic";
import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { JarvisExperience } from "@/components/jarvis/JarvisExperience";

const FooterV2 = dynamic(() =>
  import("@/components/landing/v2/FooterV2").then((m) => ({ default: m.FooterV2 }))
);

export default function JarvisPage() {
  return (
    <div data-v2 className={`${PM_KLAS} pb`}>
      <NavbarV2 light />
      <main data-v2>
        <JarvisExperience />
      </main>
      <FooterV2 light />
    </div>
  );
}
