# In-Hand Salary Calculator 2026

CTC to monthly in-hand salary for India, Tax Year 2026-27 (Income-tax Act 2025 + new Labour Codes).
English / हिंदी / Hinglish. Pure static site, everything runs in the browser.

## Local
```
npm install
npm run dev     # http://localhost:5173
npm test        # tax engine tests
npm run build   # output in dist/
```

## Deploy free
- **Vercel:** `npx vercel` (login once), then `npx vercel --prod`. URL: `<name>.vercel.app`
- **Netlify:** `npx netlify-cli deploy --build --prod`. URL: `<name>.netlify.app`
- Or push to GitHub and import the repo in Vercel/Netlify dashboard (auto-deploy on every push).

Tax rules live in `src/tax.ts`; texts in `src/i18n.ts`.
