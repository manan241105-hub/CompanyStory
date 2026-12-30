# Company Story

Company Story turns fictional company filings into a financial dashboard with a concise business narrative, annual results, filing milestones and transparent data-quality explanations.

## Features

- Company profile, latest reported shareholders and financial summary cards
- Dynamic narrative covering capital, reported profits and losses, funding and data limitations
- Revenue, profit and margin charts with year filters, currency selection, tooltips and a data table
- Range-aware insights and CSV export with filing and quality statuses
- Filing-year timeline with milestones, category filters, ordering and expand/collapse controls
- Prioritised quality issues linked to individual original records
- Searchable filing history with processed and raw views and keyboard-accessible details
- Responsive layouts, sticky navigation and reduced-motion support

## Technology

React, Vite, JavaScript, Tailwind CSS, Recharts, Lucide React and Vitest. The application runs in the browser without a backend.

## Installation and local use

Install Node.js 20.19+ or 22.12+ with npm. From the project directory run

~~~sh
npm ci
npm run dev
~~~

Open the URL printed by Vite. For a production build and local preview run

~~~sh
npm run build
npm run preview
~~~

## Project structure

~~~text
public/filings.json           Original source records
src/components/              Dashboard sections and record details
src/components.jsx           Component exports
src/utils/format.js           Date, currency and formula helpers
src/utils/process.js          Record processing and quality detection
src/utils/storyGenerator.js   Narrative and filing milestones
src/utils/financialInsights.js Comparison explanations, insights and CSV
src/utils/navigation.js       Section position logic
src/tests/                    Vitest checks
src/main.jsx                  Data loading and application entry
src/index.css                 Responsive styles
~~~

## Financial calculations

One lakh equals 100,000 rupees. One crore equals 10,000,000 rupees. Values in fields ending in `_inr` already use rupees. Profit margin is profit divided by revenue, multiplied by 100, when revenue is positive. Year-over-year change is the difference divided by the previous value, multiplied by 100. Comparisons are withheld when a year is missing or flagged, a value is invalid, or the previous value is zero or negative. Display rounding does not change the stored calculations.

## Processing and storytelling

The app fetches the original JSON and creates separate processed records. It validates dates, sorts by filing date and groups results by financial year. The story uses the first reported result, first profit, later loss and recovery, funding filings and latest available results. Timeline milestones use filing dates for grouping and identify the financial year separately. Revised accounts take precedence over superseded accounts.

Equivalent duplicate IDs are excluded from calculations while both source entries remain inspectable. Missing years contain null values and appear as chart gaps. An isolated revenue dip is flagged when both adjacent years have at least ten times its reported revenue. This screening rule cannot establish a unit error. Reported values remain unchanged, and comparisons involving the flagged year are withheld.

## Findings in the supplied records

| Finding | Handling |
| --- | --- |
| S1081 has equivalent dates in different formats | Normalise dates and exclude one copy from calculations. |
| FY 2020-21 has no accounts | Show a gap and withhold comparisons across it. |
| FY 2021-22 has two accounts | Use revised S1171 and retain S1166 as superseded. |
| S1190 precedes S1102 for the same lender and amount | Retain both dates and flag the possible chronology issue. The filings may describe different loans. |
| FY 2023-24 has an unusually low reported revenue | Preserve the figures and request verification. |
| Accounts use different currency units | Convert to rupees for calculations and show a source example. |
| Event filings have no financial year | Group them by filing date. |

## Testing

~~~sh
npm run test
npm run test -- --reporter=verbose
~~~

Tests cover the source figures, dates, conversions, revisions, gaps, warnings, narrative, milestones, comparisons, CSV and navigation calculations.

## Known limitations

Filing dates can differ from actual event dates. Director and shareholder information reflects the available filings. The anomaly rule detects isolated large dips and cannot confirm the correct unit. Loan balances cannot be inferred from matching lender names and amounts.

## Deployment instructions

When ready to deploy, import the project into Vercel with the Vite preset. Use `npm ci` for installation, `npm run build` for the build command and `dist` as the output directory. Review the deployment preview before publishing.   

## Vercel Linlk 
https://companystory-beryl.vercel.app/

