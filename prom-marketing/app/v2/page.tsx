import { Panel3D } from "@/components/scena3d/Glava3D";
import type { Metadata } from "next";

/* /v2 е вътрешният адрес на същата начална страница — държи се като
   пътека за връщане назад, ако редизайнът трябва да се отмени. За
   търсачката обаче това е точно копие на „/" със същото заглавие и
   същия текст. robots.txt го спира да се обхожда, но забранената
   страница пак може да влезе в индекса само с адрес; noindex и
   каноничен адрес към „/" затварят и тази вратичка. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  alternates: { canonical: "/" },
};

import dynamic from "next/dynamic";
import "./v2-design.css";
import "./zeleno.css";
import "./zeleno-fin.css";
import "./zhivo.css";
import "./ritam.css";
import { commissionerPm, montserratPm } from "./shrift";

import { NavbarV2 } from "@/components/landing/v2/NavbarV2";
import { HeroV3 } from "@/components/landing/v2/HeroV3";
import { ClientsV2 } from "@/components/landing/v2/ClientsV2";
import { DovolniKlientiV3 } from "@/components/landing/v2/DovolniKlientiV3";
import { UspehiV3 } from "@/components/landing/v2/UspehiV3";
import { DemoFirmaV2 } from "@/components/landing/v2/demo-firma/DemoFirmaV2";
import { PatyatV3 } from "@/components/landing/v2/PatyatV3";
import { PrizivRed } from "@/components/landing/v2/PrizivRed";
import { PRIZIV } from "@/lib/site/priziv";
import { Demota3DV2 } from "@/components/landing/v2/demota3d/Demota3DV2";
import { ConversionFloats } from "@/components/landing/v2/ConversionFloats";
import { BookingConfetti } from "@/components/effects/BookingConfetti";
import { Toaster } from "@/components/ui/sonner";
import { Scena3D } from "@/components/scena3d/Scena3D";
import { KartaSistema } from "@/components/seo/karta/KartaSistema";
import { FilmiLenta } from "@/components/seo/video/FilmiLenta";
import { FILMI_NACHALNA } from "@/lib/seo/filmi";
import { ZhivoEfekti } from "@/components/landing/v2/zhivo/ZhivoEfekti";

/* 04.10.2026 — началната страница е стегната от 22 на 12 секции (Ивайло: „малко
   разхвърлен… да го постегнем" и „да вдигнем доверието"). Свалени са секциите с
   измислени отзиви и клиенти (TestimonialsV2, SocialProofV2), фалшивите табла
   „на живо" (LiveDashboardsV2, ProductShowcaseV2, TrustStripV2), трейдингът и
   лабораторията (LiveLabsV2, QuickAccessV2), повторенията (PainPointsV2,
   IndustriesV2, FinalCTAV2) и изскачащият прозорец след 7 секунди
   (WelcomeLeadPopup). Файловете са изтрити (01.11.2026 чистка); за връщане — от git историята. */
const VideoGalleryV2 = dynamic(() => import("@/components/landing/v2/VideoGalleryV2").then((m) => ({ default: m.VideoGalleryV2 })));
const ServicesV2 = dynamic(() => import("@/components/landing/v2/ServicesV2").then((m) => ({ default: m.ServicesV2 })));
const ExpertV2 = dynamic(() => import("@/components/landing/v2/ExpertV2").then((m) => ({ default: m.ExpertV2 })));
const RoiCalculatorV2 = dynamic(() => import("@/components/landing/v2/RoiCalculatorV2").then((m) => ({ default: m.RoiCalculatorV2 })));
const FAQV2 = dynamic(() => import("@/components/landing/v2/FAQV2").then((m) => ({ default: m.FAQV2 })));
const QuickLeadFormV2 = dynamic(() => import("@/components/landing/v2/QuickLeadFormV2").then((m) => ({ default: m.QuickLeadFormV2 })));
const SocialFollowV2 = dynamic(() => import("@/components/landing/v2/SocialFollowV2").then((m) => ({ default: m.SocialFollowV2 })));
const FooterV2 = dynamic(() => import("@/components/landing/v2/FooterV2").then((m) => ({ default: m.FooterV2 })));
const StickyMobileCTA = dynamic(() => import("@/components/landing/StickyMobileCTA").then((m) => ({ default: m.StickyMobileCTA })));
const ChatWidget = dynamic(() => import("@/components/chatbot/ChatWidget").then((m) => ({ default: m.ChatWidget })));

export default function HomePageV2() {
  return (
    <div data-v2 className={`v2-scope pm-zeleno ${montserratPm.variable} ${commissionerPm.variable}`}>
      <NavbarV2 light />
      <main data-v2>
        {/* 20.12.2026 — светлата зелена гама на ivailopetev.com (zeleno.css) и
            видео отзивите на клиентите в първия екран (HeroV3). */}
        <HeroV3 />
        {/* 24.12.2026 — „по-як, по-продаващ, по-визуализиращ“: сайтът вече предлага това, което
            казват видеата (безплатна консултация + безплатно демо за фирмата + тестов период).
            Веднага след героя човек вижда демото с името на своята фирма. */}
        <DemoFirmaV2 />
        {/* 24.12.2026 — „как протича“: консултация → демо за фирмата → тестов период. Стои веднага
            след демото: човек току-що го е видял и пита как да получи своето. */}
        <PatyatV3 />
        {/* 25.10.2026 — истински отзиви дословно (lib/site/otzivi.ts). */}
        <DovolniKlientiV3 />
        {/* 03.11.2026 — „Резултати, които се виждат": числа от CRM + 3 видеа → /uspehi (lib/site/uspehi.ts). */}
        <UspehiV3 />
        <ClientsV2 />
        <Demota3DV2 />
        <PrizivRed
          tekst="Това са примери за други фирми. Твоето го правим с твоите услуги."
          ton="tamno"
          buton={PRIZIV.butonDemo}
          location="red_sled_demota"
        />
        <ServicesV2 />
        {/* 24.12.2026 — картата: как се връзват шестте услуги и кое ръководство е към коя. */}
        <KartaSistema />
        {/* Трите филма от /video са в същата секция, за да няма две видео секции. */}
        <VideoGalleryV2 scena={<Panel3D vid="video" />} filmi={<FilmiLenta filmi={FILMI_NACHALNA} zaglavie="h4" />} />
        <ExpertV2 />
        <RoiCalculatorV2 scena={<Panel3D vid="smetka" />} />
        {/* 20.12.2026 — CRMShowcaseV2 (таблото с примерни числа) слезе от началната: примерните
            суми не са истински, а гамата не му отива. Файлът остава; CRM-ът е в услугите и на /ai-crm. */}
        {/* 20.12.2026 — секцията „30 дни или не плащаш“ е свалена: нямаме такова условие. */}
        <FAQV2 scena={<Scena3D vid="vapros" razmer="malka" />} />
        <QuickLeadFormV2 scena={<Scena3D vid="obratno" razmer="malka" ton="noshtno" className="pm-kontakt-3d" />} />
        {/* 13.10.2026 — „Последвай ме в мрежите": плочки към YouTube, Instagram, TikTok, Facebook. */}
        <SocialFollowV2 />
      </main>
      <FooterV2 light />

      {/* 20.12.2026 — 3D наклонът на картите (един слушател за цялата страница) */}
      <ZhivoEfekti />
      <BookingConfetti />
      <StickyMobileCTA />
      <ChatWidget />
      <ConversionFloats />
      <Toaster theme="light" position="bottom-right" />
    </div>
  );
}
