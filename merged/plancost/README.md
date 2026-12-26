# Internet & Mobile Plan Cost Calculator

Compare two to ten real internet or mobile quotes over one to 120 months. [Open the calculator](https://coolcode.ca/internetbills/plancost/).

<!-- coolcode:guide -->
Replace the sample internet or mobile prices, including any example fees and credits. Try 12, 24 or 36 months to see when bills change and which offer costs less overall. The flat monthly target rounds the lowest total divided by the term down to a whole cent. Keep taxes consistent and adjust any final buyout when changing the term. Expand each offer for installation, device payments, end-of-term buyouts, credits and taxes. Compare up to ten offers and see the cheapest alternative against your baseline. Monthly costs export as CSV. JSON export/import preserves the entered offer terms. Saving is optional and stays in your browser.

For a phone deal, enter the service price the carrier requires and your current price. Slide the share of a gift card you would use. Compare cash paid, the buyout versus the phone’s remaining value and a year of paying a different rate after the offer.
<!-- /coolcode:guide -->

The illustrative internet switch costs $70 in month one ($55 service plus $65 setup less a $50 credit), then $55 through month 12 and $85 from month 13. Against $75 a month, the switch saves $225 after 12 months and $105 after 24. The current plan pulls ahead in month 35 if prices stay unchanged. Select 36 months to see the reversal. Neither example uses tax. The bill summary splits whenever either monthly charge changes or the cumulative lead changes, including ties. Only costs entered in the calculator count.

Select **Clear example prices and fees** before entering your own quotes to start with two zero-cost plans while keeping the comparison term. The button goes away when you start editing an offer. In the savings chart, tap a bar or use the month slider with the arrow keys to inspect both bills and the cumulative lead at that point. Bars above the zero line mean the alternative has cost less so far. Bars below mean the baseline has cost less. The selected term stays fixed, including the timing of any final buyout. Changing the term recalculates the comparison and returns the slider to the last bill.

## [Buy, finance or return a phone](https://coolcode.ca/internetbills/plancost/phone-deal/)

Use after-tax quotes for the same device. The $5/month example costs $1,910 to own with service, against $1,740 to buy and stay. Using $170 of the $200 card breaks even. Using it all gives the carrier a $30 advantage. At $50 a month afterwards against a $35 old rate, two more months erase that advantage. A return assumes the carrier accepts the device and waives the buyout. The net comparison deducts any usable credit and the estimated market value of retained phones. Only the study region and data allowance go to Internet Bills. Quotes stay in the tab.

The example and the calculator share integer-cent calculations in `web/phone.mjs`. Edit the sample there. For a changing payment schedule use the general calculator.

## Expand or customize

Edit `web/examples.json` to add a named, illustrative scenario and a stable slug. The offline builder publishes a self-canonical page with the completed example, a calculated initial result and the full editable form. Enter any offers on any page.

From the [Internet Bills root](../../README.md), run `node --test tests/*.test.mjs`, `python3 -m unittest discover -s tests`, then `python3 scripts/build.py`. With Playwright Chromium installed run `python3 tests/browser_smoke.py`. The Internet Bills Pages workflow publishes all calculator views. Quotes stay in this browser unless you export them. The dedicated calculator pages retain the Plan Cost identifier for aggregate visits. Opening the comparison inside After the promo loads no additional counter.
