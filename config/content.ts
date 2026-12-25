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
 * - Bilder ligger i mappen "public". Skriv sökvägen utan "public": "/images/judo/judo2.webp".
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

// Tid, pris och bankgiro för judon. Ändra här, så ändras det på alla sidor.
// Där det står ${judoFacts.price} i en text längre ner hämtas priset härifrån.
// Villkoren har samma uppgifter i config/legal.ts. Ändra dem där också.
export const judoFacts = {
  days: "Måndagar",
  time: "17.30–19.30",
  price: "750 kr",
  bankgiro: "5220-6166",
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
  },

  hero: {
    // Varje rad i rubriken är kort, för att den ska få plats under bilderna
    titleLines: ["Judo", "för barn", "7–12 år"],
    where: "Kärsbyhallen i Norsborg",
    free: "Första träningen är gratis.",
    secondary: { label: "Lovaktiviteter", href: "/lovaktiviteter" },
    // Samma foto, beskuret för dator och för mobil
    image: "/images/judo/judo-rad.webp",
    imagePortrait: "/images/judo/judo-rad-mobil.webp",
    alt: "Barn i judodräkt står på rad framför tränaren.",
  },

  safety: {
    title: "I judo finns inga slag eller sparkar.",
    text: "Barnen lär sig falla på ett säkert sätt.",
  },

  judo: {
    walk: "3 minuters promenad från Norsborgs tunnelbana.",
    map: "Visa på karta",
    prices: [
      { amount: "0 kr", text: "Den första träningen." },
      { amount: judoFacts.price, text: "Per termin efter det. Medlemskap ingår." },
    ],
    freedom: ["Barnen behöver inte komma varje gång.", "De behöver inte tävla varje helg."],
  },

  trainer: {
    nameLines: ["Raja", "Fernando"],
    role: "Tränare i judo",
    text: [
      "Raja har tävlat internationellt i judo.",
      "År 2023 fick Raja 6 dan. Det är en hög grad av svart bälte. Då får man bära ett rött och vitt bälte.",
    ],
    image: "/images/judo/raja-klar.webp",
    alt: "Raja Fernando i vit judodräkt med rött och vitt bälte.",
  },

  firstTime: {
    title: "Så går första gången till",
    steps: [
      { title: "Skriv till oss", text: "Berätta att ditt barn vill prova." },
      { title: "Kom till hallen", text: "Vi ses i Kärsbyhallen en måndag kl. 17.30." },
      { title: "Prova en träning", text: "Den är gratis. Sedan bestämmer ni om ni vill fortsätta." },
    ],
  },

  holiday: {
    titleLines: ["Gratis", "på loven"],
    text: "På skolloven ordnar vi lovaktiviteter. Barnen får prova olika idrotter.",
    leaders: "Utbildade ledare är med.",
    noDemands: "Det kostar ingenting och det finns inga krav.",
    // focus = vilken del av bilden som syns i den smala stolpen
    sports: [
      { name: "Bågskytte", image: "/images/sportstruck-06-25-25/Portrait/DSC00486.webp", focus: "27% 50%", alt: "En flicka siktar med pilbåge." },
      { name: "Gymnastik", image: "/images/sportstruck-06-25-25/Portrait/DSC00548.webp", focus: "20% 50%", alt: "En pojke hoppar från en plint." },
      { name: "Fotboll", image: "/images/sportstruck-06-25-25/Landscape/DSC00601.webp", focus: "77% 50%", alt: "En pojke sparkar en gul fotboll." },
      { name: "Boxning", image: "/images/sportstruck-06-25-25/Portrait/DSC00457.webp", focus: "32% 50%", alt: "Två pojkar provar boxning med handskar." },
      { name: "Schack", image: "/images/sportstruck-06-25-25/Landscape/DSC00658.webp", focus: "63% 50%", alt: "En pojke spelar schack på golvet." },
      { name: "Innebandy", image: "/images/sportstruck-06-25-25/Landscape/DSC00706.webp", focus: "42% 50%", alt: "Två barn spelar innebandy." },
    ],
    leaderImage: "/images/events/hostlov.webp",
    leaderAlt: "En ledare med texten Ledare Kliv på ryggen.",
    nextTitle: "Nästa lovaktivitet är",
    emptyTitle: "Just nu är inget planerat.",
    all: { label: "Alla lovaktiviteter", href: "/lovaktiviteter" },
  },
};

// =============================================================================
// SIDAN OM JUDO
// =============================================================================

export const judoPage = {
  search: {
    title: "Judo för barn 7–12 år i Norsborg, Botkyrka",
    description: `Judo för barn 7–12 år på måndagar i Kärsbyhallen i Norsborg. Prova en träning gratis. Sedan kostar det ${judoFacts.price} per termin.`,
  },

  // Det första man ser. Dag och tid hämtas från judoFacts.
  title: "Judo för barn 7–12 år",
  where: "Kärsbyhallen i Norsborg",
  free: "Första träningen är gratis.",
  photo: {
    src: "/images/judo/judo2.webp",
    alt: "Barn i judodräkt sitter och står tillsammans på mattan.",
  },

  training: {
    title: "Varje måndag",
    start: "Då börjar träningen.",
    end: "Då slutar träningen.",
    findUs: "Så hittar du hit",
  },

  price: {
    titleLines: ["Prova gratis.", `Sedan ${judoFacts.price} per termin.`],
    text: "Medlemskap ingår i priset. Ett år har två terminer.",
    payment: "Så betalar du",
    freedom: ["Barnen behöver inte komma varje gång.", "De behöver inte tävla varje helg."],
  },

  firstTime: {
    title: "Så går det till att prova",
    steps: [
      { title: "Skriv till oss", text: "Berätta att ditt barn vill prova." },
      { title: "Vänta på svar", text: "Vi svarar inom 2–3 arbetsdagar." },
      { title: "Kom till hallen", text: "Vi ses i Kärsbyhallen en måndag kl. 17.30." },
      { title: "Prova en träning", text: "Det är gratis. Ditt barn är med och tränar." },
      { title: "Bestäm sedan", text: "Vill ni fortsätta? Då betalar ni för terminen." },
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
    nameLines: ["Raja", "Fernando"],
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
    title: "Vill ditt barn prova?",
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
  text: "På skolloven får barn prova olika idrotter. Utbildade ledare är med.",
  photo: {
    src: "/images/sportstruck-06-25-25/Landscape/DSC00706.webp",
    alt: "Två barn spelar innebandy.",
  },

  upcoming: {
    title: "Kommande aktiviteter",
    emptyTitle: "Just nu är inget planerat.",
    emptyText: "Skriv din e-post, så mejlar vi när nästa lovaktivitet är klar.",
    // Visas när kalendern inte svarar
    unavailable: "Vi kan inte visa aktiviteterna just nu. Försök igen om en stund.",
  },

  about: {
    title: "Gratis och utan krav",
    text: "Vi vill att fler barn ska börja idrotta. Därför kostar det ingenting. Vi samarbetar med lokala föreningar.",
  },
};

// =============================================================================
// SIDAN KONTAKTA OSS
// =============================================================================

export const contactPage = {
  search: {
    title: "Kontakta oss",
    description: "Skriv till Kliv IF om judo, medlemskap eller lovaktiviteter. Vi svarar inom 2–3 arbetsdagar.",
  },

  title: "Kontakta oss",
  text: "Skriv till oss, så svarar vi inom 2–3 arbetsdagar.",
  // Visas i stället när någon har tryckt på "Prova judo gratis"
  trial: {
    title: "Prova judo gratis",
    text: "Skriv ditt namn och din e-post. Vi svarar inom 2–3 arbetsdagar.",
  },

  email: { title: "Mejla" },
  visit: { title: "Besök oss", map: "Visa på karta" },
  board: { title: "Styrelsen" },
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
      invalid: "Skriv en e-postadress, till exempel namn@exempel.se.",
    },
    phone: { label: "Ditt telefonnummer" },
    subject: {
      label: "Vad gäller det?",
      required: "Välj vad det gäller.",
      // Ändra bara `label`. `value` används av webbplatsen.
      options: [
        { value: "prova-judo", label: "Prova judo gratis" },
        { value: "membership", label: "Medlemskap" },
        { value: "activities", label: "Lovaktiviteter" },
        { value: "sportstruck", label: "Sportstruck och Sportoteket" },
        { value: "collaboration", label: "Samarbete" },
        { value: "volunteer", label: "Volontär" },
        { value: "other", label: "Något annat" },
      ],
    },
    message: { label: "Meddelande", required: "Skriv ett meddelande." },
  },
  button: "Skicka",
  messages: {
    success: "Tack! Vi har fått ditt meddelande och svarar inom 2–3 arbetsdagar.",
    invalid: "Något saknas. Titta på fälten som är markerade.",
    error: "Det gick inte att skicka just nu. Mejla oss på kontakt@klivif.se i stället.",
  },
};

export const signupForm = {
  title: "Få ett mejl när vi har en ny lovaktivitet",
  label: "Din e-post",
  button: "Mejla mig",
};

// Gäller alla formulär
export const formTexts = {
  sending: "Skickar",
  optional: "(valfritt)",
  noAnswer: "Vi fick inget svar. Kontrollera ditt internet och försök igen.",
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
