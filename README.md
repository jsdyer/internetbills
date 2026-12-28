# [Internet Bills](https://coolcode.ca/internetbills/)

Compare your bill with Canadian price studies, check what happens when a promotion ends or decide whether to buy, finance or return a phone.

<!-- coolcode:guide -->
Try After the promo and move from month 12 to 13 to see a discount expire. Choose Compare these in Plan Cost to add taxes, credits and up to eight more quotes. Try 36 months to check whether the cheaper offer stays ahead. For a phone, compare keeping your old plan with buying out or returning the device. Separate ISED price studies cover broadband back to 2008. Follow a recent study or offer to CCTS Ledger to check what people reported about the service. Complaint counts cannot tell you the risk per subscriber.
<!-- /coolcode:guide -->

## Compare public prices

Use **Pin study price** to keep one published amount in view. Select another year or area in the same service level, or tap a bar. The difference is the selected monthly amount minus the pinned amount, in nominal Canadian dollars. **Swap** reverses the comparison. A new study or level clears the pin.

For example, [compare Canada in 2024 and 2025](https://coolcode.ca/internetbills/#service=fixed&level=4&region=Canada&year=2025&pinArea=Canada&pinYear=2024). In the 2025 study’s 100+ Mbps series, $83.65 minus $78.74 gives $4.91 more per month. This describes published averages across changing samples. Your own monthly charge always compares with the selected figure.

When a price is missing, a shortcut offers the closest year with a published value in the same area and level. Ties favour the more recent year. Shared links include the study choices and optional pin. Personal charges and service quantities stay out of links and CSV exports.

## Sources and interpretation

[ISED price studies](https://ised-isde.canada.ca/site/strategic-policy-sector/en/telecommunications-policy) provide 2025 historical and regional prices and a separate 2023 broadband series. See web/data/settings.json for exact URLs. Store nominal CAD in cents. Null means unavailable. We keep the repeated identical Québec entry once and leave the missing Atlantic entry absent in the 100+ GB offer table. The CRTC dial-up reference is separate. Household comparisons simply multiply one month by twelve.

## [After the promo](https://coolcode.ca/internetbills/offers/)

The first observation on December 24, 2026 includes 18 offers across four public pages. JUCE lists B.C. communities. Purple Cow lists Atlantic service and a smaller fibre footprint. EBOX advertises Québec plans. Eastlink shows options before region selection. An advertised offer gives no guarantee of eligibility. Price sheets and annual averages are independent. CRTC policy and procedural notes link to the December letters and require review as decisions arrive.

Try the 110 Mbps JUCE observation at launch. The first 12 months at $59.95 and the next 12 at $79.95 plus $49.95 activation total $1,728.75 before tax. Change the price in either card to test another quote. Choose **Compare these in Plan Cost**. Both quotes open directly below the chart. Change the term, add tax or try another provider. **Back to offers** keeps your calculation in memory. If you change the original offers you can keep that calculation or explicitly replace it. The original version 1 JSON download and monthly CSV are still available. Only public offer identifiers and observation times appear in the share link.

[Eastlink](https://www.eastlink.ca/internet-wifi/) shows prices with a $5 monthly automatic payment discount. Its [billing terms](https://help.eastlink.ca/managing-your-account-billing/preauthorized-payment-discount/) apply it in the billing period after enrolment. The advertised rates assume the discount is in place for all 24 bills. Choose **From month 2** to add $5 to the first bill only, or **No autopay** to add $120 over two years. These choices also apply to edited rates. The first-bill adjustment goes into setup in the Plan Cost file. Installation remains separate and optional.

The [EBOX Québec](https://www.ebox.ca/en/quebec/residential/internet-packages/) observation includes the $5.95 monthly equipment rental in the advertised amount. A promotional prepaid card with separate eligibility and redemption deadlines does not reduce the bill. Updated eligibility notes create new dated editions even when the bill stays the same. Use the UTC time to distinguish observations on the same day. Earlier editions keep their original evidence and may have fewer options.

## Check complaint topics

[Compare two EBOX speeds](https://coolcode.ca/internetbills/offers/#A=ebox-150&B=ebox-500) and follow the CCTS link below the offers to see internet issues in Quebec. The year ending July 2025 predates these offers. One complaint can describe several issues. Subscriber totals are unavailable, so the counts cannot measure your chance of experiencing a problem.

The two offer choices travel as public IDs with exact observation times. EBOX, Eastlink and Purple Cow have reviewed CCTS provider labels. Two matched brands open side by side. With only JUCE selected the link covers all providers in British Columbia and explains the gap. In the 2025 ISED study, choose a year from 2023 to 2025 to open internet or wireless issues for the corresponding area. The study year and the CCTS year ending in July describe different periods.

Links open the ledger in a new tab to preserve your edits. The return link can restore the original study level and pin or both published offers. A visit from CCTS Ledger can also retain its provider pair, report year, province, service, scope and category. Private charges, service quantities, custom quotes and Plan Cost files stay out of these links and the public share links. Keep the exact labels in web/complaints.mjs aligned with CCTS Ledger’s web/prices.mjs when adding a matching provider, province or year.

## [Plan Cost](https://coolcode.ca/internetbills/plancost/)

Compare two to ten offers over one to 120 months. The [internet promotion example](https://coolcode.ca/internetbills/plancost/internet-promotion/) saves $105 over two years but costs $15 more by month 36. Check the [device financing example](https://coolcode.ca/internetbills/plancost/mobile-device-financing/) for equipment instalments, credits and a buyout, or [compare buying, financing and returning a phone](https://coolcode.ca/internetbills/plancost/phone-deal/). See the [calculator guide](merged/plancost/README.md) for the assumptions.

Your quotes, including tax rates and edits, stay in this tab unless you explicitly download or save a comparison. **Save comparison on this device** uses the existing `coolcode:plancost:comparison:v1` key on the same origin. You can load and delete older comparisons. Exported version 1 files still import in either view. The in-page calculator uses the same form and math as the dedicated page. It loads on demand without an extra page visit.

## Expand or customize

The calculator source moved here from [Plan Cost](https://github.com/jsdyer/plancost/tree/cfd6f4739d0ce047df58f3d6ec6704d0383a4444). Edit `merged/plancost/web/examples.json` to add dated examples with unique slugs. Keep the two calculator markers around the shared form in `merged/plancost/web/index.html`. Adjust the device example in `merged/plancost/web/phone.mjs`. The ordinary Internet Bills build generates the calculator pages, embedded form and phone example together. The tests below include the calculator checks.


Run `python3 -m pip install -r requirements.txt` for collection and tests. Set the public pages, regions, accepted minimums and initial selections in `offers.json`. Add a parser in `scripts/offers.py` for a new layout. Preserve stable plan identifiers and prior units. Store money in cents, including setup, monthly equipment and promotional and regular rates. Use null where typical speed, latency or access technology has not been verified. Confirm a withdrawal before accepting the exact missing IDs in that source’s `reviewed_removals` array, then remove the override after the accepted run.

Run `python3 scripts/offers.py` or use the offers.yml dispatch. The Tuesday and Friday checks retain validated price and fee changes with the original provider URL, observation timestamp and source hash in web/offers/prices.json. Insufficient or ambiguous data retain the last validated observations with a review flag. If every source fails the job fails without replacing the archive. status.json gives the earliest last successful check among tracked pages. The first capture is a baseline, with no inferred changes before then. Review any coverage or terms changes before adapting the parser.

## Annual studies

Install beautifulsoup4 and lxml for imports only. Run `python3 scripts/import_prices.py` or add `--folder DIRECTORY` containing ised2025 and ised2023 HTML. Inspect source notes, headings, row counts, market definitions and example prices before extending the importer and settings. Keep prior series distinct. Annual additions require editorial review.

## Build, test and publish

Use Python 3.12 and Node 24. The ordinary build requires no network. Install browser test support once with `python3 -m pip install -r tests/browser-requirements.txt` and `python3 -m playwright install chromium`.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

Commit the reviewed inputs, source, tests, tool.json and this guide. Push main with GitHub Pages set to GitHub Actions. Verify the published link and source dates. In the CoolCode hub follow docs/tool-lifecycle.md, import the guide with `python3 scripts/sync_guides.py --with-manifests --tool internetbills`, regenerate README and check the catalogue, Worker and watchdog registrations. Assets stay project-relative. The final build adds the shared search navigation.

## Privacy

The browser downloads the same records for every search. The shared counter receives aggregate tool events. Following a link opens its destination. Review the selections in any link you choose to share.
