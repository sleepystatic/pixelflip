import { getDashboardSignupUrl, getDashboardUrl } from '@/lib/site'
import { TRIAL_DAYS } from '@/lib/pricing'

/**
 * Where the home page ends: the ask.
 *
 * This replaced the waitlist on 2026-12-01. Accounts are open and both plans
 * start with a free trial, so the page now sends people to the dashboard's
 * sign-up form instead of collecting emails. White, because FeaturesTeaser
 * above it is purple (see the alternation note in app/page.tsx).
 */
export function TrialCta() {
  const signup = getDashboardSignupUrl()
  const dashboard = getDashboardUrl()

  return (
    <section id="get-started" className="scroll-mt-24 bg-white px-4 py-16">
      {/* Old /#waitlist links (emails, posts) still land here, on the ask. */}
      <span id="waitlist" aria-hidden="true" className="block scroll-mt-24" />
      <div className="mx-auto max-w-2xl text-center">
        <h2 className="mb-4 font-mono text-3xl font-bold text-brand-dark md:text-4xl">
          Try PixelFlip free for {TRIAL_DAYS} days
        </h2>
        <p className="mb-8 font-mono text-gray-600">
          Create an account, add your searches, and PixelFlip starts scanning right
          away. The trial works on either plan. A card is required to start; cancel
          before it ends and you aren&apos;t charged.
        </p>

        <div className="flex flex-col items-center justify-center gap-5 sm:flex-row">
          <a
            href={signup}
            className="inline-block border-2 border-brand-dark bg-brand-primary px-8 py-4 font-mono text-lg font-bold text-white hover:opacity-90"
            style={{ boxShadow: '0 0 0 3px #2D3748, 0 5px 0 0 #2D3748' }}
          >
            Start free trial
          </a>
          <a
            href={dashboard}
            className="font-mono text-sm font-bold text-brand-primary underline underline-offset-4"
          >
            Already have an account? Log in
          </a>
        </div>

        <p className="mt-6 font-mono text-xs text-gray-500">
          One free trial per person. Pre-beta pricing is half off, and you keep that
          rate for as long as you stay subscribed.
        </p>
      </div>
    </section>
  )
}
