# [Internet Bills](https://coolcode.ca/internetbills/)

Compare your home internet or mobile bill with Canadian price studies. Explore what different speeds and data allowances cost across regions and years.

<!-- coolcode:guide -->
Compare your bill with a Canadian study price. Pick a speed or mobile data level and select a year or area in the charts. The earlier study includes broadband back to 2008 and three northern cities in 2023.
<!-- /coolcode:guide -->

## Compare public prices

Use **Pin study price** to keep one published amount in view. Select another year or area in the same service level, or tap a bar. The difference is the selected monthly amount minus the pinned amount, in nominal Canadian dollars. **Swap** reverses the comparison. A new study or level clears the pin.

For example, [compare Canada in 2024 and 2025](https://coolcode.ca/internetbills/#service=fixed&level=4&region=Canada&year=2025&pinArea=Canada&pinYear=2024). In the 2025 study’s 100+ Mbps series, $83.65 minus $78.74 gives $4.91 more per month. This describes published averages across changing samples. Your own monthly charge always compares with the selected figure.

When a price is missing, a shortcut offers the closest year with a published value in the same area and level. Ties favour the more recent year. Shared links include the study choices and optional pin. Personal charges and service quantities stay out of links and CSV exports.

## Sources and interpretation

[ISED price studies](https://ised-isde.canada.ca/site/strategic-policy-sector/en/telecommunications-policy) provide 2025 historical and regional prices and a separate 2023 broadband series. See web/data/settings.json for exact URLs. Store nominal CAD in cents. Null means unavailable. We keep the repeated identical Québec entry once and leave the missing Atlantic entry absent in the 100+ GB offer table. The CRTC dial-up reference is separate. Household comparisons simply multiply one month by twelve.

## Expand or customize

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
