/**
 * The dashboard app. Every "Dashboard" / "Start free trial" button points here.
 *
 * NEXT_PUBLIC_DASHBOARD_SIGNUP_URL is the dashboard's ROOT despite the name
 * (it predates the free trial). The fallback is the production dashboard rather
 * than '#': a missing env var on Vercel used to turn every sign-up button on
 * the site into a link to nowhere.
 */
const DEFAULT_DASHBOARD_URL = 'https://dashboard.pixelflip.app/'

export function getDashboardUrl(): string {
  return process.env.NEXT_PUBLIC_DASHBOARD_SIGNUP_URL?.trim() || DEFAULT_DASHBOARD_URL
}

/**
 * The dashboard opened straight on its CREATE ACCOUNT form (`?signup=1`, read
 * by the dashboard's Auth.js), which is where the free trial starts. A
 * dashboard that predates that param simply shows its login screen, with the
 * sign-up toggle one click away.
 */
export function getDashboardSignupUrl(): string {
  try {
    const url = new URL(getDashboardUrl())
    url.searchParams.set('signup', '1')
    return url.toString()
  } catch {
    return `${DEFAULT_DASHBOARD_URL}?signup=1`
  }
}

export function isDashboardSignupConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_DASHBOARD_SIGNUP_URL?.trim())
}

/**
 * Absolute origin of the marketing site.
 *
 * Canonical URLs, OpenGraph tags and sitemap entries all have to be absolute —
 * a relative canonical is ignored, and Google treats a missing one as licence
 * to pick its own. Set NEXT_PUBLIC_SITE_URL in Vercel; the fallback is the
 * production domain so a forgotten env var degrades to correct rather than to
 * localhost leaking into published metadata.
 */
export function getSiteUrl(): string {
  const url = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (url && !/localhost|127\.0\.0\.1/.test(url)) return url.replace(/\/$/, '')
  return 'https://pixelflip.app'
}
