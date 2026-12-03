# Jextra's build of ClassroomIO

The `jextra` branch is ClassroomIO with Jextra's changes on top. Jextra's online course on Railway runs the images built from it. Keep this repository and branch public: AGPL-3.0 requires offering the source of the version we run.

## What's changed

Email (`feat(email): add Resend HTTPS API delivery...`):

- When `RESEND_API_KEY` is set, email goes through Resend's HTTPS API, because Railway blocks outbound SMTP below its Pro plan. Otherwise it uses Zoho or SMTP as before.
- The default reply-to comes from `EMAIL_REPLY_TO` instead of ClassroomIO's help inbox. Without it, replies go to the From address.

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
3. Look for new tracking code: `git grep -n -i -E "posthog|umami|senja|telemetry|no-tracking" -- apps/dashboard/src apps/api/src apps/jobs/src packages/core/src packages/ui/src`
4. Push, wait for the images to build, then point the three Railway services at the new `sha-` tag.
