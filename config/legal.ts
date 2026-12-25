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
  summary: 'Vi sparar bara det du själv skickar till oss. Vi säljer inget och använder inga reklamkakor.',
  updated: '2026-12-25',
  sections: [
    {
      title: 'Vem ansvarar?',
      text: ['Kliv Idrottsförening ansvarar för dina personuppgifter. En personuppgift är allt som kan visa vem du är, till exempel namn och e-post.'],
    },
    {
      title: 'När du skriver till oss',
      text: [
        'I formuläret skriver du ditt namn, din e-post och ditt meddelande. Du kan också skriva ditt telefonnummer.',
        'Uppgifterna skickas som ett mejl till föreningen. De sparas inte på webbplatsen. Vi använder dem bara för att svara dig.',
        'Skriv inte känsliga uppgifter i formuläret, till exempel om hälsa.',
      ],
    },
    {
      title: 'När du vill få mejl om lovaktiviteter',
      text: [
        'Vi sparar bara din e-postadress. Vi använder den för att berätta om nya aktiviteter.',
        'Längst ner i varje mejl finns länken "Sluta få mejl". När du trycker på den tar vi bort din adress direkt.',
      ],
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
      text: ['Vercel driver webbplatsen och räknar besöken. En e-posttjänst skickar våra mejl, och en databas sparar adresserna till utskicken. Vi ger inte dina uppgifter till någon annan.'],
    },
    {
      title: 'Dina rättigheter',
      text: [
        'Du kan mejla oss och be att få se, rätta eller ta bort dina uppgifter.',
        'Är du inte nöjd med vårt svar kan du klaga hos Integritetsskyddsmyndigheten, imy.se.',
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
        'Judo kostar 750 kr per termin. Medlemskap i föreningen ingår.',
        'Betala till bankgiro 5220-6166 senast 2 månader efter att terminen har börjat. Skriv barnets för- och efternamn och vilken termin det gäller.',
      ],
    },
    {
      title: 'Inga krav på närvaro',
      text: ['Barnen behöver inte komma varje gång. De behöver inte tävla varje helg.'],
    },
    {
      title: 'Lovaktiviteter',
      text: ['Våra lovaktiviteter är gratis. Utbildade ledare är med.'],
    },
    {
      title: 'Frågor',
      text: ['Skriv till oss om något är oklart.'],
    },
  ],
}
