/** Address of the site without a trailing slash, for links in mails, canonical addresses and the sitemap. */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.klivif.se').replace(/\/$/, '')
