<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep ISTART duration warnings and per-shift report identification in a shared browser-safe helper so table highlights and report details use the same rule without changing adherence calculations.
- Send report text exceeding Telegram's caption limit as lossless message chunks alongside the single image so collaborator names are never truncated.
- Resolve shift report scopes and special-branch manager groups in the browser-safe report-text helper for both text and image capture, preventing mismatched Telegram reports.
- Compute chart health counts in a browser-safe helper using considered rows and the shared duration rules; render them through a shared indicator list in the dashboard so daily report captures stay consistent without modifying adherence.
- Compose branch report images in a browser-safe capture component reusing Farol calculations, health indicators, donuts and the full capture table; keep regional daily captures separate to preserve their scope.
- Build daily report scope in its browser-safe report helper, enabling the existing special-branch filter for HUB/LR without redefining regions or changing dashboard filters.
- Compute direct/indirect hours through the browser-safe resumoJobs helper used by Job Code Summary, classified by saved job_type Work type, so dashboard and report charts share its time rules without changing adherence or filters.
- Keep the offender ranking in a browser-safe helper over existing considered Farol rows; its dialog owns independent week, branch and shift filters so opening or filtering it never changes the dashboard.
- Keep the engaged collaborator ranking in a browser-safe helper reusing Farol adherence; its dialog owns day/week/month, branch and shift filters, with existing weekday period slices, so the dashboard remains unchanged.
- Persist LMS assignments by registration and São Paulo change date through database triggers independent of replace imports; resolve each Farol day with the browser-safe temporal helper, retaining all aliases only for the first-launch cutoff.
- Keep report capture nodes and page content free of decorative overlay layers so report images and screens contain only charts, indicators and the collaborator table.
- Resolve Head Count termination status with the shared browser-safe helper before building Farol rows and in the terminated-employee panel, so every period and report excludes the same registrations without deleting history.
- Build the weekly offender report text in a browser-safe helper over rankingOfensores and capture the shared collaborator offender table, so the report matches the Ofensores dialog.
- Pass the collaborator branch to the shared activity classifier when building Farol rows, so branch-specific job aliases recalculate daily and historical periods without rewriting source launches.
- Keep OMS CUP independent of operational data: validate its fixed group/bracket shape in a browser-safe helper, publish read-only standings, and save version-checked changes only after the server-side approved ADM account check.
- Keep Process log parsing and BR_ branch resolution in a browser-safe helper; all log and branch-mapping reads/writes require the server-side approved ADM account check.
- Group identical Process log errors in the browser-safe helper after screen filters, retaining all source occurrences and metadata so counts never delete or hide saved history.
- Keep operational tables behind server functions: approved-email reads require the signed site session and administrative writes require the approved ADM account session, so browser code never uses privileged clients or anonymous table access.
- Keep HUB sector assignments in a browser-safe helper keyed by manager and shift; store configuration behind approved ADM account server functions and project dashboard-only groups so reports and source launches retain their identities.

- Authenticate operational access with verified Cloud Auth tokens in an encrypted httpOnly cookie; preserve email approvals in access_requests and assign admin roles only to confirmed accounts through access_levels synchronization, never PINs or browser email storage.
