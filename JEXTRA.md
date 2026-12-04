# Jextra's build of ClassroomIO

The `jextra` branch is ClassroomIO with Jextra's changes on top. Jextra's online course on Railway runs the images built from it. Keep this repository and branch public: AGPL-3.0 requires offering the source of the version we run.

## What's changed

Email (`feat(email): add Resend HTTPS API delivery...`):

- When `RESEND_API_KEY` is set, email goes through Resend's HTTPS API, because Railway blocks outbound SMTP below its Pro plan. Otherwise it uses Zoho or SMTP as before.
- The default reply-to comes from `EMAIL_REPLY_TO` instead of ClassroomIO's help inbox. Without it, replies go to the From address.

Emails point at Jextra, not ClassroomIO. These changes are also marked with `Jextra:` comments.

- Every email's footer links to jextra.com and its privacy policy, which covers the course, instead of ClassroomIO's website, terms and privacy policy.
- Emails without an organization's branding, such as password resets and email verification, show "Jextra School" at the top instead of ClassroomIO's logo, which loaded from ClassroomIO's CDN.
- The password-reset email asks people to reply rather than write to ClassroomIO's help address.
- Newsfeed emails link to the post on our course site (`DASHBOARD_ORIGIN`), as other student emails do, instead of `<site>.myclassroomio.com`, and their replies go to `EMAIL_REPLY_TO` instead of ClassroomIO's noreply address when they don't go to the post's author.
- Content reports are emailed to `MODERATION_EMAIL`, which is set on `cio-api`; without it they would go to ClassroomIO's help inbox.

Analytics removed. Each of these changes is marked with a `Jextra:` comment, so `git grep -n "Jextra:"` lists them.

- The dashboard never starts PostHog, Umami or the Senja widget, because `licenseApi.hasAccess('no-tracking')` is always true.
- The dashboard no longer relays `/ingest` to PostHog.
- The API and jobs never send product events or the instance usage ping to PostHog. The ping can be turned back on only by setting `CIO_TELEMETRY_DISABLED=false`.
- The license check doesn't contact ClassroomIO when no `LICENSE_KEY` is set.
- A "Source code" link to this branch appears on the sign-in page, in the student sidebar and in course sidebars, as AGPL-3.0 section 13 requires.

ClassroomIO's own course stats (page views, enrollments and completions, shown to course admins) are unchanged. They stay in our database.

Upstream tests in `apps/api/src/__tests__` that check PostHog events and the usage ping expect them to be sent, so they aren't meant to pass on this branch.

## Images

Pushing to `jextra` runs `.github/workflows/jextra-images.yml`. It builds `ghcr.io/jextrainc/classroomio-api`, `-dashboard` and `-jobs`, each tagged `sha-<commit>` and `jextra`. Railway's `cio-api`, `cio-dashboard` and `cio-jobs` services use the `sha-` tag.

## Updating to a new ClassroomIO release

1. `git fetch upstream --tags`
2. `git switch jextra && git merge vX.Y.Z`, resolving any conflicts around the `Jextra:` comments.
3. Look for new tracking code: `git grep -n -i -E "posthog|umami|senja|telemetry|no-tracking" -- apps/dashboard/src apps/api/src apps/jobs/src packages/core/src packages/ui/src`. Then look for ClassroomIO links or addresses that could reach students by email: `git grep -n -i -E "@classroomio\.com|//[a-z0-9.-]*classroomio\.com|clsrio\.com|TENANT_ROOT_DOMAIN" -- packages/email/src apps/api/src/services apps/jobs/src packages/db/src/auth`. As of v1.0.1, these hits need nothing: the link-preview image (`og.ts`), embed widgets (`widget-payload.ts`), sign-in host checks (`resolve-verification-org.ts`), admin test emails (`student-email-templates.ts`), the welcome email that only new dashboard accounts get (`welcome.ts`), and the content-report default that `MODERATION_EMAIL` overrides (`report.ts`).
4. Push, wait for the images to build, then point the three Railway services at the new `sha-` tag.
