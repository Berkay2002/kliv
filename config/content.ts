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

  title: "Judo",
  text: "Judo för barn 7–12 år. Första träningen är gratis.",
  photo: {
    src: "/images/judo/judo2.webp",
    alt: "Barn i judodräkt sitter och står tillsammans på mattan.",
  },

  training: {
    title: "När och var",
    text: `Vi tränar varje måndag kl. ${judoFacts.time} i Kärsbyhallen.`,
  },

  firstTime: {
    title: "Prova gratis",
    text: "Ditt barn får prova en träning gratis. Skriv till oss innan ni kommer.",
  },

  payment: {
    title: "Pris och betalning",
    price: `Judo kostar ${judoFacts.price} per termin. Medlemskap ingår.`,
    deadline: `Betala till bankgiro ${judoFacts.bankgiro}. Betala senast 2 månader efter att terminen har börjat.`,
    // Byt till nästa termin ibland, så att exemplet inte ser gammalt ut
    note: "Skriv barnets namn och termin när du betalar. Exempel: ”Förnamn Efternamn, VT 2027”.",
  },

  freedom: {
    title: "Kom när ni kan",
    text: "Barnen behöver inte komma varje gång. De behöver inte tävla varje helg.",
  },

  trainer: {
    title: "Vår tränare",
    name: "Raja Fernando",
    text: "Raja har tävlat internationellt i judo. År 2023 fick Raja 6 dan. Det är en hög grad av svart bälte.",
    image: "/images/judo/raja-klar.webp",
    alt: "Raja Fernando i vit judodräkt med rött och vitt bälte.",
  },

  findUs: {
    title: "Hitta till hallen",
    walk: "Hallen ligger 3 minuters promenad från tunnelbanan i Norsborg.",
    parking: "Parkera gratis i 5 timmar utanför hallen. Du behöver en p-skiva.",
    map: "Visa på karta",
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
    description: "Skriv till Kliv IF om medlemskap, lovaktiviteter eller samarbete. Vi svarar inom 2–3 arbetsdagar.",
  },

  title: "Kontakta oss",
  text: "Skriv till oss, så svarar vi inom 2–3 arbetsdagar.",
  toTrial: { text: "Vill ditt barn prova judo?", link: "Boka en gratis träning" },
  // Visas där formuläret var, när meddelandet är skickat
  thanks: {
    title: "Tack! Vi har fått ditt meddelande.",
    text: "Vi svarar på din e-post inom 2–3 arbetsdagar.",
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
    button: "Boka gratis träning",
    answer: "Vi svarar inom 2–3 arbetsdagar.",
    thanks: {
      title: "Tack! Vi har fått ditt meddelande.",
      text: "Vi svarar på din e-post inom 2–3 arbetsdagar.",
      wait: "Vänta på vårt svar innan ni kommer.",
      training: "Då tränar vi",
    },
  },

  email: { title: "Mejla" },
  visit: { title: "Hitta till hallen", walk: "3 minuters promenad från Norsborgs tunnelbana.", map: "Visa på karta" },
  board: { title: "Styrelsen" },
};

// =============================================================================
// SMÅ SIDOR: tack, fel och avsluta mejl
// =============================================================================

// För den som skickar ett formulär utan JavaScript. Texten gäller både kontakt och mejl om lovaktiviteter.
export const sentPage = {
  title: "Tack!",
  text: "Vi har fått det du skickade.",
  contact: "Har du skrivit till oss? Då svarar vi inom 2–3 arbetsdagar.",
  trial: "Ska ditt barn prova judo? Vänta på vårt svar innan ni kommer.",
  signup: "Vill du få mejl om lovaktiviteter? Då mejlar vi när nästa är klar.",
  link: "Till startsidan",
};

export const notSentPage = {
  title: "Det gick inte att skicka",
  text: "Gå tillbaka till formuläret i din webbläsare. Titta på fälten och försök igen.",
  email: "Går det inte ändå? Mejla oss.",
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
      invalid: "Skriv en e-postadress, till exempel namn@exempel.se.",
    },
    phone: { label: "Ditt telefonnummer" },
    // Bara när ett barn ska prova judo
    age: {
      label: "Barnets ålder",
      hint: "Judon är för barn 7–12 år. Är barnet yngre eller äldre? Skriv ändå, så svarar vi.",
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
    message: { label: "Meddelande", required: "Skriv ett meddelande.", trialHint: "Vill fler barn prova? Skriv deras ålder här." },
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
