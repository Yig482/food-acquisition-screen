# Acquisition screen: small Croatian food and drink companies (FINA 2023–2025)

Interactive dashboard scoring 20 Croatian food and drink producers out of 100 for a strategic buyer like Atlantic Grupa:
growth, margin and balance sheet from filed accounts, plus brand, fit and export judgement scores.
Static site (HTML/CSS/JS + Chart.js), no build step.

- `data.js`: financials from FINA annual statements (via CompanyWall) and the scores from the Excel workbook
- `app.js`: renders the shortlist, explorer, findings and full table
- Deploy: import the repo in Vercel (Framework preset: **Other**, no build command).
