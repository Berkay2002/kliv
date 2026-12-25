/**
 * JURIDISKA TEXTER: /integritetspolicy och /villkor.
 * Ändra datumet i `updated` när du ändrar texten. En rad som börjar med "– " blir en punkt i en lista.
 */

export interface LegalPage {
  title: string
  /** Kort svar överst på sidan, och beskrivningen i sökresultat. */
  summary: string
  /** Datum då texten senast ändrades: ÅÅÅÅ-MM-DD. */
  updated: string
  sections: { title: string; text: string[] }[]
}

export const privacyPolicy: LegalPage = {
  title: 'Så hanterar vi dina uppgifter',
  summary: 'Vi sparar det du skickar till oss och räknar besök. Vi säljer inget och använder inga reklamkakor.',
  updated: '2026-12-25',
  sections: [
    {
      title: 'Vem ansvarar?',
      text: [
        'Kliv Idrottsförening, org.nr 802509-8842, ansvarar för dina personuppgifter. En personuppgift är allt som kan visa vem du är, till exempel namn och e-post.',
        'Mejla kontakt@klivif.se eller skriv till Tomtbergavägen 370A, 145\u00a071\u00a0Norsborg.',
      ],
    },
    {
      title: 'När du skriver till oss',
      text: [
        'I formuläret skriver du ditt namn, din e-post och ditt meddelande. Du kan också skriva ditt telefonnummer.',
        'Vill ditt barn prova judo? Då frågar vi också hur gammalt barnet är, men inte vad barnet heter.',
        'Uppgifterna skickas som ett mejl till föreningen. De sparas inte på webbplatsen.',
        'Vi får använda uppgifterna för att vi behöver dem för att svara dig. Lagen kallar det berättigat intresse. Vill du att vi tar bort mejlet? Skriv till oss.',
        'När du skickar ett formulär sparar vi en kod för din ip-adress. Den stoppar robotar. Koden är borta inom två dygn.',
        'Skriver du till oss sparar vi också en kod för meddelandet lika länge. Den hjälper oss att undvika dubbla mejl. Ingen kan läsa meddelandet i koden.',
        'Skriv inte känsliga uppgifter i formuläret, till exempel om hälsa.',
      ],
    },
    {
      title: 'När du vill få mejl om lovaktiviteter',
      text: [
        'Vi sparar din e-postadress för att berätta om nya aktiviteter. Du har sagt ja till mejlen. Lagen kallar det samtycke.',
        'Först får du ett välkomstmejl. Har någon annan skrivit din adress? Avsluta med länken i det mejlet.',
        'Vi sparar adressen tills du slutar. Du kan sluta när du vill. Tryck på ”Sluta\u00a0få\u00a0mejl” längst ner i ett mejl och sedan på knappen. Då tar vi bort din adress direkt. Den är borta ur säkerhetskopian inom ett dygn.',
      ],
    },
    {
      title: 'Bilder',
      text: ['På webbplatsen finns bilder från våra aktiviteter. Vill du att vi tar bort en bild på dig eller ditt barn? Mejla oss.'],
    },
    {
      title: 'När du besöker webbplatsen',
      text: [
        'Vi räknar besök för att se vilka sidor som används. Statistiken visar inte vem du är och använder inga kakor.',
        'Inloggning med kakor finns bara för föreningens administratör.',
      ],
    },
    {
      title: 'Vilka hjälper oss?',
      text: [
        'Vercel driver webbplatsen och räknar besöken. Cloudinary sparar en del bilder. Clerk sköter inloggningen för vår administratör. En e-posttjänst skickar våra mejl. Neon har databasen med adresserna till utskicken. Den finns i Tyskland.',
        'Vercel, Cloudinary, Clerk och Neon är företag i USA, så uppgifter kan hanteras där.',
      ],
    },
    {
      title: 'Dina rättigheter',
      text: [
        'Du kan be att få se, rätta, ta bort eller flytta dina uppgifter. Du kan också säga nej till hur vi använder dem, eller be oss pausa. Mejla oss.',
        'Är du inte nöjd kan du klaga hos Integritetsskydds\u00admyndigheten, imy.se.',
      ],
    },
  ],
}

export const terms: LegalPage = {
  title: 'Villkor',
  summary: 'Det här gäller när ditt barn tränar judo hos oss eller är med på en lovaktivitet.',
  updated: '2026-12-25',
  sections: [
    {
      title: 'Prova judo gratis',
      text: ['Ditt barn får prova en träning gratis. Skriv till oss innan ni kommer.'],
    },
    {
      title: 'Avgift',
      text: [
        'Judo kostar 750\u00a0kr per termin. Medlemskap i föreningen ingår.',
        'Betala till bankgiro 5220-6166 senast 2\u00a0månader efter att terminen har börjat. Skriv barnets för- och efternamn och vilken termin det gäller.',
      ],
    },
    {
      title: 'Inga krav på närvaro',
      text: ['Barnen behöver inte komma varje gång. De behöver inte tävla varje helg.'],
    },
    {
      title: 'Lovaktiviteter',
      text: ['Våra lovaktiviteter är gratis, om inget annat står. Våra ledare är med.'],
    },
    {
      title: 'Frågor',
      text: ['Skriv till oss om något är oklart.'],
    },
  ],
}
