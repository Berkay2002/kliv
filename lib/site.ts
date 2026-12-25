/** Address of the site without a trailing slash, for links in mails, canonical addresses and the sitemap. */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.klivif.se').replace(/\/$/, '')

/** Links come from the calendar, so only our own paths and ordinary web and mail addresses are let through. */
export const isSafeLink = (href: string) => /^\/(?![/\\])[^\s]*$/.test(href) || /^(https?:\/\/|mailto:)[^\s]+$/.test(href)
