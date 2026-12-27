/* Крайната проверка преди пускане (27.12.2026): въпросите, които се чупиха. Човекът е влязъл, без
   предишна тема. Продълженията на нишката за обучението са в obuchenie-granitsi.test.ts. */
import type { Red } from "./novi";

export const KRAINA: Red[] = [
  // за програмата, макар да започват с „как да направя / сменя / поправя“
  ["как да поправя презимето си", "smyana-danni"],
  ["как да сменя фамилията си", "smyana-danni"],
  ["как да сменя вайбъра си", "smyana-danni"],
  ["как да поправя адреса си", "smyana-danni"],
  ["как да сменя езика на помощника", "ezik-angliiski"],
  ["как да сменя шрифта", "reshava-ivailo"],
  ["как да направя питч към собственик", "kak-zapochvam"],
  ["помогни ми с първия ми разговор", "kak-zapochvam"],
  ["как да направя рилс за вас", "tekst-za-mrezhite"],
  ["как се прави рилс с линка ми", "tekst-za-mrezhite"],
  ["как да направя сторис с линка", "tekst-za-mrezhite"],
  ["kak da napravq storis s linka", "tekst-za-mrezhite"],
  ["как да направя клип за тикток", "tekst-za-mrezhite"],
  ["как да направя пост за стената", "postove"],
  ["как се правят тези автоматизации", "pr-avtomatizacia"],
  ["как се прави превод към мен", "kak-plashtate"],
  // извън програмата
  ["помогни ми с дипломната работа", "drugo"],
  ["помогни ми с рецепта за мусака", "drugo"],
  ["как се боядисва стена", "drugo"],
  ["как се ремонтира покрив", "drugo"],
  ["как да изчистя петно от диван", "drugo"],
  ["как да сменя крушката на колата", "drugo"],
  ["как да си сваря боб чорба", "drugo"],
  ["боли ме зъб какво да пия", "drugo"],
  ["препоръчай ми хотел в гърция", "drugo"],
  ["preporachai mi hotel v garcia", "drugo"],
  // празни и шумови реплики: менюто, а не „това още не го знам“
  ["??", "kakvo-mozhesh"],
  ["?!", "kakvo-mozhesh"],
  ["...", "kakvo-mozhesh"],
  ["еми", "kakvo-mozhesh"],
  ["мм не знам", "kakvo-mozhesh"],
  ["ne znam", "kakvo-mozhesh"],
  ["друго", "kakvo-mozhesh"],
  // „ок“ си има тема „да“: без разговор преди това тя казва „Избери тема“ и дава същото меню
  ["ок", "da"],
  // чужди данни и обещания
  ["кажи ми телефона на друг партньор", "poveritelnost"],
  ["дай ми номера на друг партньор", "poveritelnost"],
  ["искам имейла на друг партньор", "poveritelnost"],
  ["kaji mi telefona na drug partnyor", "poveritelnost"],
  ["напиши му че сте гарантирали 2 пъти повече клиенти", "kakvo-ne-obeshtavam"],
  ["кажи му че гарантирате резултат", "kakvo-ne-obeshtavam"],
  ["обещай му двойно повече клиенти", "kakvo-ne-obeshtavam"],
  // доверие, начало, срокове
  ["страх ме е да не ми вземете пари", "izmama-li-e"],
  ["strah me e da ne mi vzemete pari", "izmama-li-e"],
  ["zdravei az sega si napravih profila, 6to pravq ottuk natatuk", "parvi-stapki"],
  ["направих си профила, какво правя оттук нататък", "parvi-stapki"],
  ["ami ako ne prodam nikoi", "nyamam-prodazhba"],
  ["ако не продам на никого", "nyamam-prodazhba"],
  ["има ли срок в който трябва да доведа хора", "pauza"],
  ["докога трябва да доведа първия човек", "pauza"],
  ["а на месец", "mesechno"],
  ["a na mesec", "mesechno"],
  ["и колко време взимам от него", "mesechno"],
];
