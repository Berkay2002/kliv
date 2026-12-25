/** An e-mail address in the text becomes a link. The capture group puts the addresses at the odd places. */
export const withLinks = (text: string) =>
  text.split(/([\w.-]+@[\w-]+\.\w+)/).map((part, i) => (i % 2 ? <a key={i} href={`mailto:${part}`}>{part}</a> : part))
