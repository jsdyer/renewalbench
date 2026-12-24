# Renewal Bench

[Open Renewal Bench](https://coolcode.ca/renewalbench/) — a private Canadian fixed-rate mortgage renewal workspace. Enter up to eight written offers and compare payments, interest, fees and debt remaining on the **same date**. The calculators use local inputs and no live lender rates. A separate public-data page compares mortgage arrears.

<!-- coolcode:guide -->
Compare written fixed-rate offers over a period no longer than the shortest term. The editable example compares a $400,000 mortgage over 36 months, with different rates and upfront fees; those offers are invented. Include your own fees and lender-quoted penalties, then inspect both borrowing cost and the amount owing. Dated lump sums apply to every offer; recurring extras and contract limits are set per offer. Save deliberately on your device or export a private JSON workspace, schedule CSV and text report. Use the payment curve to see how a different renewal rate changes the monthly payment at the same balance and amortization. Select a point to read its exact payment and change from your current rate.


Try the switching calculator with a sale after payment 23. Renewing at 4.39% costs $518.06 less than switching to 4.19%. Advance to payment 24, when the fictional $1,500 cash back becomes yours to keep. Switching now costs $1,045.12 less. Replace the example fees with written amounts. Clear a break charge to see which dates need a lender quote.
Open Mortgage arrears to compare the past-due share in your area with Canada and the same quarter in 2019 and 2025. Each basis point of change corresponds to one mortgage per 10,000. This comparison stays separate from your private quotes.
<!-- /coolcode:guide -->

The first-screen payment example uses the same $400,000 balance, 240 months and 4% to 5% fixed-rate scenario as the editable payment panel. The comparison excludes taxes and insurance. On the main calculator, the payment curve comes before the offer form. The prepayment example opens with the two offers. The horizontal axis follows the actual rate intervals. The dashed zero line marks the current monthly payment. Chart points, the keyboard-accessible rate selector and the exact-value table all use the same cent-rounded monthly payment estimates. Editing a scenario clears the old result until recalculation. The three calculators and the historical comparison appear in the project sitemap.

## [Mortgage arrears by area](https://coolcode.ca/renewalbench/arrears.html)

[The published quarterly series](https://www.cmhc-schl.gc.ca/professionals/housing-markets-data-and-research/housing-data/data-tables/mortgage-and-debt/mortgage-delinquency-rate-canada-provinces-cmas) uses Equifax Canada data for Canada, the provinces and selected metropolitan areas. The first saved comparison covers 56 quarters from 2012 Q3 through 2026 Q2 across 45 areas. The release was published November 27, 2026. We use observed quarters only. Data are unadjusted for seasonality. Reporting revisions cover 2019 through 2022 and exclude earlier quarters.

The unit is mortgage loans at least 90 days past due per 10,000 mortgages. Multiply the source percentage by 100. A movement of one loan per 10,000 is one basis point, or 0.01 percentage point. This is a rate, not an estimate of the actual number of delinquent loans. The selected quarter is compared with the same quarter in previous years. The national benchmark comes from the published national figure. Area-level trends cannot predict an individual outcome. The page never loads the calculator workspace or passes financial inputs to a publisher.

Adapted from Canada Mortgage and Housing Corporation, Mortgage Delinquency Rate: Canada, Provinces and CMAs, 2026 Q2. This does not constitute an endorsement by Canada Mortgage and Housing Corporation of this product. The historical comparison includes the applicable notice in each edition. See the [terms for using the data](https://www.cmhc-schl.gc.ca/professionals/housing-markets-data-and-research/housing-data/cmhc-licence-agreement-use-of-data). The original workbook remains with its publisher.

## [Is it worth switching lenders?](https://coolcode.ca/renewalbench/switching-costs.html)

The two-offer comparison uses the same monthly annuity, cent rounding and month-end dates as the full workspace. A sale means you settle the loan immediately after that payment. The last selectable month is the shortest quoted term, remaining amortization or earlier payoff. Interest and principal are accrued once in each dated schedule. The amount to settle is shown separately.

The fictional example starts January 1, 2027 at $400,000 with 240 months remaining. For a three-year term, the 4.39% renewal has no upfront cost. Switching to 4.19% costs $900 in legal fees, $350 for appraisal, $450 to transfer and $300 in other fees. A $1,500 bonus is repayable in full until payment 24. Both early break charges are set to an illustrative $2,000. Renewing costs $1,220.17 less after 12 months. At payment 24, switching costs $1,045.12 less.

- Use your own written offers, or **Use my quotes** to clear the example. Count each fee once. Fees added to the loan increase the debt and interest. A fee the lender covers in full costs you zero. Confirm zero before entering it.
- Choose bonus eligibility, the amount received at funding and the repayment rule. Enter the first month when the entire bonus is yours. Full or fixed amounts apply until that month. Prorating assumes the amount repaid equals bonus × remaining months to release ÷ release month, rounded to cents. Eligibility and actual contract wording take precedence. Obligations beyond the term, delayed payouts, taxes, portability and daily prorating are excluded.
- Choose **One date** for a payout quote. A quoted break charge applies only on that date, leaving other early months unranked. **Flat test** is a sensitivity check over every earlier month. The early break charge ends at maturity. Enter any exit processing fees separately, even at maturity. The calculator never estimates an interest rate differential.
- For each date, cost equals interest plus upfront, financed and exit fees, break charge and bonus repaid, less cash back received. The same amount equals payments plus net cash charges plus remaining balance minus original principal. A missing charge blocks the affected verdict. Adding cash costs changes the result dollar for dollar. Financing changes both debt and interest.
- **Print** or save a text report for the selected date. The CSV contains all monthly outcomes. The private JSON file reopens the comparison using schema `coolcode.renewalbench.switching.v1`. No automatic device storage is used.
- To bring in offers from the main tool, export its workspace as JSON. Load it here with **Open JSON**. This requires exactly two standard monthly offers without payment overrides, recurring extras or lump sums. Offer 1 becomes Renew and offer 2 becomes Switch. Starting fees and initial penalties become other upfront costs. The original cashback is a planning input, so eligibility and repayment rules need confirmation. Exit charges remain unknown. Names and notes stay in the original file. The original workspace and its save format are unchanged.

Switching method reviewed December 21, 2026 against [FCAC renewal costs](https://www.canada.ca/en/financial-consumer-agency/services/mortgages/renew-mortgage.html), [FCAC early exit costs](https://www.canada.ca/en/financial-consumer-agency/services/mortgages/break-mortgage-contract.html), [FCAC penalties](https://www.canada.ca/en/financial-consumer-agency/services/mortgages/reduce-prepayment-penalties.html) and [an RBC example of a remaining-term repayment](https://www.rbcroyalbank.com/mortgages/cash-back-mortgage.html). The fictional example models no named bank.

## Use your own offers

1. Enter the starting balance, renewal/advance date, remaining amortization in months, and common comparison horizon. For example, 240 months means 20 years. A 36-month and 60-month offer can both be compared for 36 months; this does **not** value the following 24 months or imply the longer contract ends then.
2. Replace the invented offer names, nominal annual fixed rates, term lengths and payment frequencies. Add or duplicate offers as needed. All dollars are CAD.
3. Open **Fees, extra payments & contract notes**. Enter upfront fees, financed fees, retained cashback, and any lender-quoted penalty/clawback. Zero means no amount is included, not that the lender confirmed no charge. Record quote dates/expiry and conditions in notes.
4. Optionally enter a quoted base payment, excluding tax/insurance and recurring extras. Otherwise the tool calculates a base payment. Add recurring extras per offer, or dated lump sums shared across every offer.
5. Enter the actual annual lump-sum dollar allowance and recurring increase percentage if known. Blank means unknown; zero permits none. The checks only compare amounts, not every contractual restriction. The app never guesses a lender's interest-rate differential or a future renewal rate.
6. Compare, review warnings, and open **Payment schedule**. Editing any input invalidates the displayed results until you recalculate.
7. Save explicitly in this browser, or export JSON to reopen elsewhere. CSV contains the selected offer's event schedule; the text report contains all comparison results and assumptions. Files contain personal financial inputs: choose where you share them.

## Calculation convention

This model covers nominal annual **fixed** rates compounded twice annually. It does not model variable rates or determine qualification.

For annual rate `j` as a decimal and `f` payments per year, the equivalent period rate is `(1 + j/2)^(2/f) - 1`. A monthly annuity uses the entered remaining amortization and rounds to cents. Payment amounts follow FCAC's published frequency conversions, with final cent rounding:

| Frequency | Base amount | Dates in this model |
| --- | --- | --- |
| Monthly | Monthly annuity | Monthly start-date anniversaries |
| Twice monthly | Monthly ÷ 2 | Midpoint, then next monthly anniversary |
| Every two weeks | Monthly × 12 ÷ 26 | Every 14 days |
| Weekly | Monthly × 12 ÷ 52 | Every 7 days |
| Accelerated every two weeks | Monthly ÷ 2 | Every 14 days |
| Accelerated weekly | Monthly ÷ 4 | Every 7 days |

A quoted base payment overrides the amount calculation. Monthly anniversaries preserve month-end starts; other days clamp in short months. Twice-monthly midpoint dates round down to a day. First payments occur after the start date. Weekly calendars may include 53 dates in a year, or 27 biweekly dates. Business-day shifts, irregular first periods and arbitrary lender debit calendars are not implemented; compare the schedule to the actual lender offer.

Between regular dates, interest compounds proportionally to the elapsed days in that scheduled period. For example, a lump sum halfway between monthly dates uses half the equivalent monthly growth exponent before and after that event. Money is held as integer cents; accrued interest rounds at **every cash event** and the comparison end. This explicit estimate convention can differ from lender daily-accrual, capitalization and rounding rules. A non-payment comparison end includes its accrued interest.

On the same day, regular payment applies first, then recurring extra, then lump sums. Payments are capped at the debt remaining; no interest accrues after payoff. If the debt grows or an entered payment fails to cover accrued interest, the app warns. Over-limit planned prepayments remain in the model and produce warnings; they are not silently reduced to a contractual cap. Requested lumps after payoff are not spent.

Upfront fees and the entered penalty are paid at the start. Financed fees increase debt and therefore interest. Retained cashback is received at the start. Additional unknown penalties, cashback clawbacks, taxes, insurance, investment returns, discounting/time value of money and switching expenses not entered are excluded.

- **Borrowing cost** = interest + upfront fees + financed fees + entered penalty − cashback kept.
- **Net cash outlay** = actual mortgage payments (including extras/lumps) + upfront fees + entered penalty − cashback kept.
- Accounting check: cash outlay + amount owing − original starting balance = borrowing cost.

The lump cap resets on each loan anniversary, not January 1. A lender may instead use a calendar year, original balance percentages, particular dates, minimums, a limited number of payments, or approval rules. Those are recorded in notes and require review. A small cost difference may be outweighed by portability, contract restrictions or other excluded factors. These are estimates, not a recommendation to accept an offer.

## Sources and validation

Method reviewed **2026-11-25** against these primary sources. The date is a method review, not a quote date or a claim that market rates were updated:

- [FCAC: choosing a mortgage — terms, frequency conversions, cashback and flexibility](https://www.canada.ca/en/financial-consumer-agency/services/mortgages/choose-mortgage.html)
- [FCAC: fixed mortgage information-box example — compounding and required disclosures](https://www.canada.ca/en/financial-consumer-agency/services/industry/bulletins/information-box-examples/credit-agreement-fixed-mortgage.html)
- [FCAC: prepayment privileges and penalties](https://www.canada.ca/en/financial-consumer-agency/services/mortgages/reduce-prepayment-penalties.html)
- [FCAC: renewing your mortgage](https://www.canada.ca/en/financial-consumer-agency/services/mortgages/renew-mortgage.html)
- [FCAC mortgage calculator](https://itools-ioutils.fcac-acfc.gc.ca/MC-CH/MC-CH-eng.aspx?lang=eng)

The model regression tests include the familiar $100,000 / 5% / 25-year monthly payment of $581.60. Independent present-value summation, monthly closed-form balances and daily accumulation check the implementation separately from its event loop. Tests cover frequency conversions, leap/month-end dates, partial final periods, equal horizons, lump timing/order, fees, limits, underpayment, capped payoff, safe exports, and adding offers beyond the example count. The FCAC information-box example also includes payment elements such as possible property tax; this app does not claim to reproduce that example's displayed all-in payment.

## Privacy and storage

Quote inputs and imported files remain in tab memory until **Save on this device**. Explicit local storage uses `coolcode:renewalbench:workspace`. Load does not change the saved file; Forget saved removes that key without clearing the active tab. There is no automatic save, cloud account or third-party financial API. JSON imports must have schema `coolcode.renewalbench.v1`, valid known fields and be smaller than 1 MB. Limits are eight offers, 200 dated lumps, 480 amortization months and 120 comparison months. These are browser model bounds, not lending eligibility rules.

The built page fetches its bundled invented example. The shared CoolCode metrics script records aggregate tool opens by tool ID only; quote inputs and URL parameters are excluded. Source/help links leave the site only when opened. All user strings render as text, never HTML. CSV cells that could trigger spreadsheet formulas are escaped. Downloads are generated locally; no upload endpoint exists.

## Develop and publish

No npm install or production dependency is needed. Use Node 24+ and Python 3.12+:

```sh
python3 -m pip install -r requirements.txt
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server 8000 --directory dist
```

Browser tests use Playwright as a test-only dependency. On Ubuntu with Google Chrome installed:

```sh
python3 -m pip install -r tests/browser-requirements.txt
CHROMIUM_PATH="$(command -v google-chrome)" python3 tests/browser_smoke.py
```

CI uses `ubuntu-24.04` and the runner's Google Chrome, checks desktop/mobile flows at a project subpath, and uploads screenshots. PRs check and build. Successful `main` builds deploy via GitHub Pages; set **Settings → Pages → Source → GitHub Actions**. Deploy only `dist/`; do not commit it or add a CNAME. Keep relative assets for `/renewalbench/`.

## Expand or customize

For mortgage arrears, edit `arrears.json` and add a published name such as `"Winnipeg"` to `shortcuts`, or add a comparison year such as `2022` to `baseline_years`. The visitor can already choose every published area and earlier year for the same quarter. Review source changes and the data terms before changing the publication URL or lowering the minimum area threshold.

With Python 3.11+ and curl, run `python3 -m pip install -r requirements.txt` then `python3 scripts/refresh_arrears.py`. The collector follows the publisher’s public download link, checks the workbook labels, quarter continuity, coverage and rate precision, then computes the area comparisons. The workbook itself is not committed. Each changed comparison receives a content-addressed edition under `web/arrears/archive/`. The index in `web/arrears/status.json` records the source checksum, publication date, quarter, area count and UTC check time. A failed validation keeps the earlier index in place. Older quarters in the first edition reflect figures published at the time of collection. Commit the configuration and archive updates together after testing and merge to main for GitHub Pages.

Edit `web/data/switching.json` to change the two-offer example and starting sale month. Keep its named inputs and schema. Review the static worked example on the page, README and numeric test fixtures together after changes. The calculator caps the chart at the selected terms and computes every possible whole month, up to 120. Amend repayment choices in `web/switching-model.mjs`, interaction in `web/switching.mjs` and layout in `web/switching-costs.html` and `web/switching.css`. The share image is the 1200 by 630 Chromium screenshot of `scripts/share.html` at device scale 1, using the local blueprint and key artwork. No data refresh is required. Recheck linked lender and FCAC examples when reviewing the method.

Before release, run `node --test tests/*.test.mjs`, `python3 -m unittest discover -s tests -v`, `python3 scripts/build.py` and `python3 tests/browser_smoke.py` with Playwright Chromium installed. Inspect the generated pages at a project subpath, publish to main after passing the checks and verify the production comparison, links and sitemap after Pages deployment.

The editable starting scenario is `web/data/example.json`. Change its balance, dates, fees or `quotes` array while preserving the schema. For example, add a third quote object with its own name, rate, term and fee fields; quote counts and validation follow the actual input and do not require two offers. Values are invented examples and must remain labelled as such. Visitors can enter unrelated offers, save their own workspace, or import a valid JSON file without changing the repository.

Payment formulas, bounds and calendar conventions live in `web/model.mjs`; UI bindings live in `web/app.mjs`. If a new convention is added, keep it explicit in saved inputs, schedules, reports, tests and this README rather than changing a result silently. Add a model test and a browser flow for any new feature. Run the commands above, commit and push to `main`; there is no data-fetch workflow to run and no API key/secret to set.

For release, the hub imports `tool.json` and the marked guide, regenerates its homepage/README, Worker registration and sitemap, and reconciles repository audit and live-page probes. Follow the [CoolCode lifecycle](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md). There is **no collector or freshness schedule** to register with the watchdog for this app; its ordinary public-page probe still belongs in hub integration. Template helper scripts remain for future maintenance but are not active scheduled jobs.

## Separate payment-rate scenarios

The **What would a different rate do to my payment?** panel is a separate calculator. Enter the expected balance and remaining amortization at renewal plus your current and assumed next nominal rates. Choose a whole-year shortcut to fill the months and recalculate, or enter the exact number of months and press **Calculate payment scenario**. It uses the same verified Canadian semiannual monthly payment formula as the main model. It shows the difference per month and a table of nearby assumed rates. These are hypothetical rates, not lender offers or predictions, and a policy-rate change is never applied automatically.

This panel does not alter workspace offers, project a quoted rate past its term, estimate future balances or calculate hypothetical lifetime interest. Fees, taxes, insurance and lender-specific variable/adjustable payment rules are excluded. Its inputs stay in tab memory and are not part of existing workspace saves or exports. A link to BankRate Lab provides the explicit official decision calendar and observed historical changes. No new API, secret, collector or scheduled workflow is introduced.

## Ready-to-use example

[What Does an Extra $100 per Mortgage Payment Save?](https://coolcode.ca/renewalbench/monthly-prepayments.html) opens this scenario in the same tool. Compare two examples of the same $400,000 fixed-rate mortgage. The second adds $100 to every monthly payment. Inspect the interest paid and balance owing after three years, then enter your own terms and permitted prepayments.

### From monthly payment to written offers

After calculating a payment change, **Copy balance and months to offers** fills only the starting balance and remaining months. Review your separate rates, dates, terms, fees and comparison period before recalculating. **Undo copy** restores both prior fields until you edit the offer workspace. Neither action saves anything to the device.
