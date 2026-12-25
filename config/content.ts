/**
 * TEXTERNA PÅ WEBBPLATSEN
 *
 * Här ändrar föreningen text, priser, tider och bilder.
 *
 * Så gör du:
 * 1. Leta upp rätt del. Varje sida har en egen del med rubrik.
 * 2. Ändra bara texten mellan citattecknen: "så här".
 * 3. Låt orden till vänster om kolon, kommatecken och klamrar stå kvar.
 * 4. Spara. Webbplatsen byggs om, och ändringen syns efter några minuter.
 *
 * Bra att veta:
 * - Skriv kort. Högst en tanke i varje mening.
 * - Bilder ligger i mappen "public". Skriv sökvägen utan "public": "/images/judo/judo1.webp".
 * - `alt` beskriver en bild för den som inte ser den. Skriv vad som händer, men inga namn på barn.
 * - Skolloven finns i config/holidays.ts. Integritetspolicy och villkor finns i config/legal.ts.
 * - Lovaktiviteter läggs in på webbplatsens sida /admin, inte här.
 */

// =============================================================================
// FÖRENINGEN: visas på flera sidor och i sökmotorer
// =============================================================================

export const organizationInfo = {
  name: "Kliv Idrottsförening",
  shortName: "Kliv IF",
  organizationNumber: "802509-8842",
  foundedDate: "2017-06-29",
  address: {
    hall: "Kärsbyhallen",
    street: "Tomtbergavägen 370A",
    postalCode: "145 71",
    city: "Norsborg",
  },
  mapLink: "https://www.google.com/maps/search/?api=1&query=Tomtbergav%C3%A4gen+370A%2C+145+71+Norsborg",
  contact: {
    // Hit skickas det som någon skriver i formuläret på webbplatsen
    email: "kontakt@klivif.se",
  },
  socialMedia: {
    facebook: "https://www.facebook.com/spearif",
    instagram: "https://www.instagram.com/spear_if/",
  },
};

// Styrelsen. Lägg till en person genom att kopiera en hel rad.
export const board = [
  { name: "Muhammet Tozak", role: "Ordförande", email: "muhammet@klivif.se" },
  { name: "Maria Rafaelius", role: "Medlemsansvarig", email: "maria@klivif.se" },
  { name: "Eldar Ljuca", role: "Aktivitetsansvarig", email: "eldar@klivif.se" },
  { name: "Binel Elias", role: "PR-ansvarig", email: "binel@klivif.se" },
  { name: "Leah Aybar", role: "PR-ansvarig", email: "leah@klivif.se" },
];

// Håller ihop "750 kr" och "2–3" på samma rad. Det finns inget synligt tecken för det.
const unbroken = (text: string) => text.replace(/ (?=kr)/, "\u00a0").replace("–", "\u2060–\u2060");

// Så snabbt svarar vi. Ändra här, så ändras det på alla sidor.
const replyTime = unbroken("2–3 arbetsdagar");

const weekdays = ["måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag", "söndag"] as const;

// Dag, tid, pris och bankgiro för judon. Ändra här, så ändras det på alla sidor.
// Där det står ${judoFacts.day} eller ${judoFacts.price} i en text längre ner hämtas det härifrån.
// Villkoren har samma uppgifter i config/legal.ts. Ändra dem där också.
const training: { day: (typeof weekdays)[number]; start: string; end: string } = {
  day: "måndag", // med liten bokstav
  start: "17.30",
  end: "19.30",
};
export const judoFacts = {
  ...training,
  price: unbroken("750 kr"),
  bankgiro: "5220-6166",
  // Räknas ut från dagen och tiderna. Ändra inget här.
  weekday: weekdays.indexOf(training.day),
  days: `${training.day[0].toUpperCase()}${training.day.slice(1)}ar`,
  time: `${training.start}–${training.end}`,
};

// Den röda knappen
export const trial = {
  label: "Prova judo gratis",
  shortLabel: "Prova gratis",
  href: "/kontakta-oss?amne=prova-judo",
};

// Menyn högst upp och längst ner
export const navigation = [
  { name: "Judo", href: "/judo" },
  { name: "Lovaktiviteter", href: "/lovaktiviteter" },
  { name: "Kontakta oss", href: "/kontakta-oss" },
];

// =============================================================================
// STARTSIDAN
// =============================================================================

export const homePage = {
  // Rubrik och text i sökmotorer
  search: {
    title: "Judo för barn 7–12 år i Norsborg, Botkyrka",
    description: "Kliv IF har judo för barn 7–12 år i Kärsbyhallen i Norsborg. Första träningen är gratis. På loven har vi gratis lovaktiviteter.",
    // Visas i stället när någon kommande lovaktivitet kostar pengar
    descriptionWhenPriced: "Kliv IF har judo för barn 7–12 år i Kärsbyhallen i Norsborg. Första träningen är gratis. På loven har vi lovaktiviteter.",
  },

  hero: {
    // Varje rad i rubriken är kort, för att den ska få plats under bilderna
    titleLines: ["Judo", "för barn", "7–12 år"],
    where: "Kärsbyhallen i Norsborg",
    free: "Första träningen är gratis.",
    then: `Sedan ${judoFacts.price} per termin.`,
    secondary: { label: "Gratis lovaktiviteter", labelWhenPriced: "Lovaktiviteter", href: "/lovaktiviteter" },
    // Samma foto, beskuret för dator och för mobil
    image: "/images/judo/judo-rad.webp",
    imagePortrait: "/images/judo/judo-rad-mobil.webp",
    alt: "Barn i judodräkt står på rad på mattan.",
  },

  safety: {
    title: "I judo finns inga slag eller sparkar.",
    text: "Barnen lär sig falla på ett säkert sätt.",
  },

  judo: {
    walk: "3 minuters promenad från Norsborgs tunnelbana.",
    parking: "Gratis parkering i 5 timmar med p‑skiva.",
    map: "Visa på karta",
    prices: [
      { amount: unbroken("0 kr"), text: "Den första träningen." },
      { amount: judoFacts.price, text: "Per termin efter det. Medlemskap ingår." },
    ],
    freedom: "Barnen behöver inte komma varje gång. De behöver inte tävla varje helg.",
  },

  firstTime: {
    title: "Så går första gången till",
    // En kort mening för varje steg
    steps: [
      `Skriv till oss att ditt barn vill prova. Vi svarar inom ${replyTime}.`,
      `När vi har svarat kommer ni till Kärsbyhallen en ${judoFacts.day} kl. ${judoFacts.start}.`,
      "Träna gratis och bestäm er sedan.",
    ],
    image: "/images/judo/judo1.webp",
    alt: "Barn i judodräkt sitter på rad på den gröna mattan.",
  },

  trainer: {
    title: "Raja Fernando är tränare",
    text: [
      "Raja har tävlat internationellt i judo.",
      "År 2023 fick Raja 6 dan. Det är en hög grad av svart bälte. Då får man bära ett rött och vitt bälte.",
    ],
    image: "/images/judo/raja-klar.webp",
    alt: "Raja Fernando i vit judodräkt med rött och vitt bälte och en blombukett.",
  },

  holiday: {
    // Raderna med whenPriced visas i stället när någon kommande lovaktivitet kostar pengar. Då får det inte stå att allt är gratis.
    titleLines: ["Gratis", "på loven"],
    titleLinesWhenPriced: ["På loven"],
    text: "På skolloven får barn prova olika idrotter. Utbildade ledare är med.",
    noDemands: "Det kostar ingenting och det finns inga krav.",
    noDemandsWhenPriced: "Det finns inga krav.",
    // Fyra bilder, två på varje rad: först liggande och stående, sedan stående och liggande
    photos: [
      { image: "/images/events/hostlov.webp", alt: "En ledare med texten Ledare Kliv på ryggen pratar med barn vid boxningshandskar." },
      { image: "/images/sportstruck-06-25-25/Portrait/DSC00486.webp", alt: "En flicka siktar med pilbåge bredvid en ledare." },
      { image: "/images/sportstruck-06-25-25/Portrait/DSC00548.webp", alt: "Två pojkar hoppar från en plint." },
      { image: "/images/sportstruck-06-25-25/Landscape/DSC00572.webp", alt: "En ledare ler och håller en mits medan en flicka boxas." },
    ],
    // Aktiviteterna hämtas från kalendern och loven från config/holidays.ts
    nextTitle: "Nästa lovaktivitet", // sedan kommer dagen, till exempel "måndag 1 mars"
    emptyTitle: "Just nu är inget planerat.",
    signup: "Vill du få ett mejl när nästa lovaktivitet är klar?",
    all: { label: "Alla lovaktiviteter", href: "/lovaktiviteter" },
  },
};

// =============================================================================
// SIDAN OM JUDO
// =============================================================================

export const judoPage = {
  search: {
    // En annan titel än startsidan, annars tävlar sidorna med varandra i sökmotorer
    title: `Judo för barn på ${judoFacts.days.toLowerCase()} i Kärsbyhallen, Norsborg`,
    description: `Judo för barn 7–12 år på ${judoFacts.days.toLowerCase()} i Kärsbyhallen i Norsborg. Prova en träning gratis. Sedan kostar det ${judoFacts.price} per termin.`,
  },

  // Det första man ser. Dag och tid hämtas från judoFacts.
  title: "Judo för barn 7–12 år",
  where: "Kärsbyhallen i Norsborg",
  free: "Första träningen är gratis.",
  then: `Sedan ${judoFacts.price} per termin.`,
  // Fotot är beskuret så att inget ansikte hamnar mellan bilderna. Byter ni foto: titta på mobil och dator.
  photo: {
    src: "/images/judo/judo-gruppen.webp",
    alt: "Barn och ungdomar i judodräkt visar sina diplom. Tränaren står bakom dem.",
  },

  training: {
    title: `Varje ${judoFacts.day}`,
    // Länken går till formuläret för att prova. Samma mening står där, vid barnets ålder.
    age: { text: "Judon är för barn 7–12 år. Yngre eller äldre?", link: "Skriv ändå, så svarar vi." },
    start: "Då börjar träningen.",
    end: "Då slutar träningen.",
    freedom: "Barnen behöver inte komma varje gång. De behöver inte tävla varje helg.",
    findUs: "Så hittar du hit",
  },

  price: {
    // Priset hämtas från judoFacts och står mellan before och after.
    title: "Prova gratis.",
    before: "Sedan",
    after: "per termin.",
    text: "Medlemskap ingår i priset. Ett år har två terminer.",
    payment: "Så betalar du",
  },

  firstTime: {
    title: "Så går det till att prova",
    // href gör steget till en länk: till formuläret, till vägen hit och till hur man betalar
    steps: [
      { title: "Skriv till oss", href: trial.href, text: "Berätta att ditt barn vill prova." },
      { title: "Vänta på svar", text: `Vi svarar inom ${replyTime}.` },
      { title: "Kom till hallen", href: "#hitta", text: `Vi ses i Kärsbyhallen en ${judoFacts.day} kl. ${judoFacts.start}.` },
      { title: "Prova en träning", text: "Det är gratis. Ditt barn är med och tränar." },
      { title: "Bestäm sedan", href: "#betala", text: "Vill ni fortsätta? Då betalar ni för terminen." },
    ],
  },

  payment: {
    title: "Så betalar du",
    text: "Betala från din bank till vårt bankgiro. Skriv de här uppgifterna:",
    bankgiro: "Bankgiro",
    copy: "Kopiera",
    copied: "Kopierat",
    amount: "Belopp",
    message: "Meddelande",
    // Byt till nästa termin ibland, så att exemplet inte ser gammalt ut
    example: "Förnamn Efternamn, VT 2027",
    exampleText: ["Skriv ditt barns namn och terminen.", "VT är vårterminen. HT är höstterminen."],
    deadline: "Betala senast",
    deadlineText: "2 månader efter att terminen har börjat",
  },

  safety: {
    title: "I judo finns inga slag eller sparkar.",
    text: "Barnen lär sig falla på ett säkert sätt.",
  },

  trainer: {
    name: "Raja Fernando",
    role: "Tränare i judo",
    text: [
      "Raja har tävlat internationellt i judo.",
      "År 2023 fick Raja 6 dan. Det är en hög grad av svart bälte. Då får man bära ett rött och vitt bälte.",
    ],
    image: "/images/judo/raja-klar.webp",
    alt: "Raja Fernando ler och håller en blomma. Några barn i judodräkt står bakom.",
  },

  findUs: {
    title: "Så hittar du hit",
    walk: "Hallen ligger 3 minuters promenad från tunnelbanan i Norsborg.",
    parking: "Parkera gratis i 5 timmar utanför hallen. Du behöver en p‑skiva. Den visar när du parkerade.",
    map: "Visa på karta",
    // Kartan är ritad efter OpenStreetMap. Flyttar ni till en annan hall måste den ritas om (app/judo/HallMap.tsx).
    drawing: {
      alt: "Karta. Vägen går från Norsborgs tunnelbana, över Hallundavägen, till Kärsbyhallen vid Tomtbergavägen.",
      station: "Tunnelbanan",
      walk: "3 minuter",
      source: "Kartdata: OpenStreetMap",
    },
  },

  end: {
    titleLines: ["Vill ditt", "barn prova?"],
    text: "Skriv till oss. Fråga gärna om du undrar något.",
  },
};

// =============================================================================
// SIDAN OM LOVAKTIVITETER
// =============================================================================

export const holidayPage = {
  search: {
    title: "Gratis lovaktiviteter i Norsborg och Botkyrka",
    description: "På skolloven får barn prova olika idrotter gratis med Kliv IF i Botkyrka. Utbildade ledare är med. Se nästa aktivitet.",
  },
  title: "Gratis lovaktiviteter",

  // Visas i stället när någon kommande aktivitet kostar pengar. Då får det inte stå att allt är gratis.
  searchWhenPriced: {
    title: "Lovaktiviteter i Norsborg och Botkyrka",
    description: "På skolloven får barn prova olika idrotter med Kliv IF i Botkyrka. Utbildade ledare är med. Se nästa aktivitet.",
  },
  titleWhenPriced: "Lovaktiviteter",

  upcoming: {
    more: "Mer om aktiviteten",
    title: "Kommande aktiviteter",
    // Rubriken över alla utom den första
    others: "Fler lovaktiviteter",
    // När samma aktivitet kommer flera gånger: "Även 8 mars, 15 mars och 9 gånger till"
    also: "Även",
    moreTimes: "gånger till",
    emptyTitle: "Just nu är inget planerat.",
    emptyText: "Skriv din e-post, så mejlar vi när nästa lovaktivitet är klar.",
    // Visas när kalendern inte svarar
    unavailable: "Vi kan inte visa aktiviteterna just nu. Försök igen om en stund.",
  },

  stations: {
    title: "Det här har barnen fått prova",
    // focus = vilken del av bilden som syns, från sidan och uppifrån. zoom = hur mycket bilden förstoras mot den punkten, 1 är inget.
    // Ett hörn klipps bort: uppe till höger på bild 1, 3, 5 och 7, uppe till vänster på de andra. Där ska ingen ha sitt ansikte.
    photos: [
      { name: "Boxning", image: "/images/sportstruck-06-25-25/Landscape/DSC00572.webp", focus: "50% 45%", alt: "En ledare håller en mits medan en flicka boxas." },
      { name: "Bågskytte", image: "/images/sportstruck-06-25-25/Landscape/DSC00488.webp", focus: "50% 25%", alt: "En flicka siktar med pilbåge bredvid en ledare." },
      { name: "Gymnastik", image: "/images/sportstruck-06-25-25/Landscape/DSC00523.webp", focus: "50% 45%", alt: "Barn hänger i romerska ringar bredvid en ledare." },
      { name: "Innebandy", image: "/images/sportstruck-06-25-25/Landscape/DSC00706.webp", focus: "50% 80%", alt: "Två barn spelar innebandy." },
      { name: "Schack", image: "/images/sportstruck-06-25-25/Landscape/DSC00658.webp", focus: "50% 60%", alt: "En ledare och en pojke spelar schack på golvet." },
      { name: "Jättejenga", image: "/images/sportstruck-06-25-25/Landscape/DSC00585.webp", focus: "95% 54%", zoom: 1.84, alt: "En ledare rör vid en kloss i ett högt torn. Några barn är med." },
      { name: "Fotboll", image: "/images/sportstruck-06-25-25/Landscape/DSC00601.webp", focus: "50% 60%", alt: "En pojke sparkar en gul fotboll mot en ledare." },
    ],
  },

  about: {
    titleLines: ["Utbildade ledare är med.", "Det finns inga krav."],
    why: "Vi vill att fler barn ska börja idrotta.",
    free: "Därför kostar det ingenting.", // Visas inte när någon kommande aktivitet kostar pengar
    partners: "Vi samarbetar med lokala föreningar.",
  },
};

// Sidan för en enda aktivitet. Aktiviteten själv kommer från kalendern.
export const activityPage = {
  // Visas bara när ni har fyllt i ålder, pris eller anmälan på /admin. Till exempel: "7–12 år. Kostar 50 kr. Anmälan behövs."
  facts: {
    allAges: "Alla barn",
    years: "år",
    free: "Gratis",
    costs: "Kostar",
    noSignup: "Anmälan behövs inte",
    signup: "Anmälan behövs",
  },
  to: "till",
  map: "Visa på karta",
  // Knappen från kalendern, när den inte har fått någon egen text
  link: "Läs mer",
  linkGoesTo: "Knappen går till",
  calendar: "Lägg till i kalendern",
  share: "Dela",
  shared: "Länken är kopierad.",
  notShared: "Kopiera länken:",
  ask: { text: "Undrar du något?", link: "Skriv till oss" },
  all: "Alla lovaktiviteter",
  notFound: { title: "Aktiviteten finns inte", text: "Den är kanske över.", next: "Det här händer härnäst:" },
  unavailable: { title: "Aktiviteten kan inte visas just nu", text: "Vår kalender svarar inte. Försök igen om en stund." },
};

// =============================================================================
// SIDAN KONTAKTA OSS
// =============================================================================

export const contactPage = {
  search: {
    title: "Kontakta oss",
    description: `Skriv till Kliv IF om medlemskap, lovaktiviteter eller samarbete. Vi svarar inom ${replyTime}.`,
  },

  title: "Kontakta oss",
  text: `Skriv till oss, så svarar vi inom ${replyTime}.`,
  // Står före namnet och dagen, när någon har tryckt på "Skriv till oss" på sidan om en aktivitet
  aboutActivity: "Det gäller",
  toTrial: { text: "Vill ditt barn prova judo?", link: "Boka en gratis träning" },
  // Visas där formuläret var, när meddelandet är skickat
  thanks: {
    title: "Tack! Vi har fått ditt meddelande.",
    // Mellan de två raderna står adressen som personen skrev
    to: "Vi svarar till",
    when: `inom ${replyTime}.`,
    wrongAddress: "Är adressen fel? Mejla oss på",
  },

  // Visas i stället när någon har tryckt på "Prova judo gratis"
  trial: {
    search: {
      title: "Prova judo gratis i Norsborg",
      description: `Boka en gratis träning i judo för barn 7–12 år. ${judoFacts.days} ${judoFacts.time} i Kärsbyhallen i Norsborg.`,
    },
    title: "Prova judo gratis",
    when: `${judoFacts.days} ${judoFacts.time}`,
    where: "Kärsbyhallen i Norsborg",
    after: `Sedan ${judoFacts.price} per termin.`,
    button: "Boka gratis träning",
    // Står med stor text både före och efter att formuläret är skickat
    wait: "Vänta på vårt svar innan ni kommer.",
    answer: `Vi svarar inom ${replyTime}.`,
    thanks: {
      training: "Då tränar vi",
    },
  },

  email: { title: "Mejla" },
  visit: { title: "Hitta till hallen", walk: "3 minuters promenad från Norsborgs tunnelbana.", map: "Visa på karta" },
  board: { title: "Styrelsen" },
};

// =============================================================================
// SIDAN /admin, där ni lägger in lovaktiviteter
// =============================================================================

export const adminPage = {
  // Föreningens egna bilder att välja mellan. `name` syns under bilden, `alt` beskriver den för den som inte ser den.
  pictures: [
    { name: "Ledare", src: "/images/events/hostlov.webp", alt: "Ledare och barn tar på sig boxningshandskar." },
    { name: "Bågskytte", src: "/images/sportstruck-06-25-25/Landscape/DSC00488.webp", alt: "En flicka siktar med pilbåge." },
    { name: "Boxning", src: "/images/sportstruck-06-25-25/Landscape/DSC00572.webp", alt: "Barn provar boxning med en ledare." },
    { name: "Gymnastik", src: "/images/sportstruck-06-25-25/Landscape/DSC00523.webp", alt: "Barn provar romerska ringar." },
    { name: "Fotboll", src: "/images/sportstruck-06-25-25/Landscape/DSC00601.webp", alt: "En pojke sparkar en gul fotboll." },
    { name: "Innebandy", src: "/images/sportstruck-06-25-25/Landscape/DSC00706.webp", alt: "Två barn spelar innebandy." },
    { name: "Schack", src: "/images/sportstruck-06-25-25/Landscape/DSC00658.webp", alt: "En pojke spelar schack på golvet." },
    { name: "Spel", src: "/images/sportstruck-06-25-25/Landscape/DSC00585.webp", alt: "Barn och ledare bygger ett torn av träklossar." },
  ],
};

// =============================================================================
// SMÅ SIDOR: tack, fel och avsluta mejl
// =============================================================================

// För den som skickar ett formulär utan JavaScript. Texten gäller både kontakt och mejl om lovaktiviteter.
export const sentPage = {
  title: "Tack!",
  text: "Vi har fått det du skickade.",
  // En av de här två, beroende på formuläret
  contact: `Vi svarar inom ${replyTime}.`,
  signup: "Vi mejlar dig när det finns en ny lovaktivitet.",
  link: "Till startsidan",
};

export const notSentPage = {
  title: "Det gick inte att skicka",
  // När något i formuläret var fel. Sedan kommer en lista med det som ska ändras.
  text: "Något behöver ändras:",
  causes: {
    name: "Skriv ditt namn.",
    email: "Skriv hela din e-postadress, till exempel namn@exempel.se.",
    subject: "Välj vad det gäller.",
    age: "Skriv barnets ålder med siffror, till exempel 8.",
    message: "Skriv ett meddelande på högst 5000 tecken.",
    phone: "Skriv ett telefonnummer på högst 40 tecken.",
  },
  back: "Gå bakåt i din webbläsare. Då finns det du skrev kvar.",
  // När felet är hos oss
  failed: "Felet är hos oss. Vänta en stund och försök igen.",
  email: "Går det inte ändå? Mejla oss.",
  // När ingen vet om det kom fram
  unknown: { title: "Vi vet inte om det kom fram", text: "Det tog för lång tid. Skicka inte igen. Mejla oss och fråga." },
  // När samma nätverk har skickat väldigt många formulär på en timme
  tooMany: { title: "Det gick inte att skicka", text: "Vi har fått många formulär från ditt nätverk. Vänta en timme, eller mejla oss." },
  links: { trial: "Till formuläret för att prova judo", contact: "Till kontaktformuläret", signup: "Till lovaktiviteter" },
};

export const unsubscribePage = {
  title: "Sluta få mejl",
  text: "Tryck på knappen, så får du inga fler mejl om lovaktiviteter.",
  button: "Sluta få mejl",
  // Svaren. Rubriken byts mot `title` när sidan har ett svar.
  done: { title: "Klart", text: "Du får inga fler mejl från oss." },
  noToken: { title: "Länken är inte hel", text: "Öppna länken från mejlet igen." },
  oldLink: { title: "Länken gäller inte längre", text: "Du kan redan ha slutat få mejl. Får du ändå mejl? Skriv till oss." },
  error: { title: "Det gick inte just nu", text: "Du får fortfarande mejl. Öppna länken i mejlet igen om en stund." },
};

export const notFoundPage = {
  title: "Sidan finns inte",
  text: "Den kan ha flyttats eller tagits bort.",
};

export const errorPage = {
  title: "Något gick fel",
  text: "Sidan kunde inte visas just nu.",
  button: "Försök igen",
};

// =============================================================================
// FORMULÄR
// =============================================================================

export const contactForm = {
  fields: {
    name: { label: "Ditt namn", required: "Skriv ditt namn." },
    email: {
      label: "Din e-post",
      required: "Skriv din e-post, så att vi kan svara.",
    },
    phone: { label: "Ditt telefonnummer" },
    // Bara när ett barn ska prova judo
    age: {
      label: "Barnets ålder",
      hint: `${judoPage.training.age.text} ${judoPage.training.age.link}`,
      required: "Skriv barnets ålder med siffror, till exempel 8.",
    },
    subject: {
      label: "Vad gäller det?",
      required: "Välj vad det gäller.",
      // Ändra bara `label`. `value` används av webbplatsen.
      options: [
        // Har ett eget formulär, och finns därför inte i listan på sidan.
        { value: "prova-judo", label: "Prova judo gratis" },
        { value: "membership", label: "Medlemskap" },
        { value: "activities", label: "Lovaktiviteter" },
        { value: "sportstruck", label: "Sportstruck och Sportoteket" },
        { value: "collaboration", label: "Samarbete" },
        { value: "volunteer", label: "Volontär" },
        { value: "other", label: "Något annat" },
      ],
    },
    message: { label: "Meddelande", required: "Skriv ett meddelande.", trialOpen: "Fler barn eller en fråga?", trialHint: "Vill fler barn prova? Skriv deras ålder här." },
  },
  button: "Skicka",
  messages: {
    success: `Tack! Vi har fått ditt meddelande och svarar inom ${replyTime}.`,
    invalid: "Något behöver ändras. Titta på fälten som är markerade.",
  },
};

// När en e-postadress inte är rätt skriven. Gäller alla formulär.
export const emailFaults = {
  noAt: "Tecknet @ saknas. Skriv till exempel namn@exempel.se.",
  space: "Ta bort mellanrummet i adressen.",
  end: "Ta bort tecknet sist i adressen.",
  letters: "Vi kan inte mejla adresser med å, ä eller ö före @. Kontrollera din adress.",
  comma: "Byt kommatecknet mot en punkt.",
  noEnding: "Slutet saknas, till exempel .se eller .com.",
  other: "Skriv en hel e-postadress, till exempel namn@exempel.se.",
};

export const signupForm = {
  title: "Få ett mejl när vi har en ny lovaktivitet",
  label: "Din e-post",
  button: "Mejla mig",
  // Adressen som personen skrev står mellan de två delarna
  done: ["Tack! Vi mejlar", "när det finns en ny aktivitet."],
};

// Gäller alla formulär
export const formTexts = {
  sending: "Skickar",
  stillSending: "Vi skickar fortfarande. Stäng inte sidan.",
  optional: "(valfritt)",
  noAnswer: "Vi fick inget svar. Kontrollera ditt internet och försök igen.",
  // Visas när felet är hos oss
  failed: `Det gick inte att skicka just nu. Mejla oss på ${organizationInfo.contact.email} i stället.`,
  // Visas när samma nätverk har skickat väldigt många formulär på en timme
  tooMany: `Det gick inte att skicka. Vi har fått många formulär från ditt nätverk. Vänta en timme, eller mejla oss på ${organizationInfo.contact.email}.`,
  // Visas när svaret dröjer eller nätet bryts, så att ingen vet om det kom fram. Knappen försvinner då.
  unknown: `Vi fick inget svar. Vi vet inte om det kom fram. Skicka inte igen. Mejla oss på ${organizationInfo.contact.email} och fråga.`,
};

// =============================================================================
// SIDFOTEN, längst ner på alla sidor
// =============================================================================

export const footer = {
  links: [
    { name: "Så hanterar vi dina uppgifter", href: "/integritetspolicy" },
    { name: "Villkor", href: "/villkor" },
  ],
};
