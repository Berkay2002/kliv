/**
 * Skolloven i Botkyrka. Sidan om lovaktiviteter visar nästa lov när inget är planerat.
 * Kopiera datumen från https://www.botkyrka.se/forskola-och-skola/terminer-och-lov varje sommar, i ordning.
 * `name` är bestämd form, som i "Nästa lov är sportlovet".
 */
export const holidays = [
  { name: 'jullovet', start: '2026-12-19', end: '2027-01-07' },
  { name: 'sportlovet', start: '2027-03-01', end: '2027-03-05' },
  { name: 'påsklovet', start: '2027-03-30', end: '2027-04-02' },
  { name: 'sommarlovet', start: '2027-06-12', end: '2027-08-22' },
  { name: 'höstlovet', start: '2027-11-01', end: '2027-11-05' },
]

/** The holiday that is going on or comes next. Undefined when the list has run out, and then nothing is shown. */
export function nextHoliday(now = new Date()) {
  const today = now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })
  return holidays.find(({ end }) => end >= today)
}
