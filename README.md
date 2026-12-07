# [Internet Bills](https://coolcode.ca/internetbills/)

Compare your home internet or mobile bill with Canadian price studies. Explore what different speeds and data allowances cost across regions and years.

<!-- coolcode:guide -->
Compare your bill with a Canadian study price. Pick a speed or mobile data level and select a year or area in the charts. The earlier study includes broadband back to 2008 and three northern cities in 2023.
<!-- /coolcode:guide -->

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
