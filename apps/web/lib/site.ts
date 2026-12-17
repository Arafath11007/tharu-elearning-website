/** The public address, for links in the sitemap and in shared pages. */
export const siteUrl = () => process.env.SITE_URL || "http://localhost:3000";

/** Each line lights up with its market on Home. The wording is tied to that design, so it has no field in the admin. */
export const HOME_HEADLINE = { india: "Mumbai by day.", us: "New York by night." } as const;
