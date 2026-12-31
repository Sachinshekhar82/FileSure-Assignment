# Antigravity AI Chat Export (Verbatim)

- **Tool:** Google Antigravity IDE
- **Exported directly from:** local session `transcript_full.jsonl` (programmatic verbatim export, unedited)
- **Session ID:** `362717e8-8237-40d4-9733-77e5d1417023`
- **Note:** Only XML transport wrappers (`<USER_REQUEST>`, `<ADDITIONAL_METADATA>`, `<USER_SETTINGS_CHANGE>`) are stripped from display; all user messages and assistant replies are included verbatim.

---

## User (2026-12-28T18:09:44Z)

FileSure (filesure.in) holds the official records of every Indian company and LLP: master data, directors, financials, filings and the original MCA documents. A small team builds it with the best AI tools available.
Use AI. We expect it. Claude, ChatGPT, Cursor, Copilot, anything you like. We are not testing whether you can work without AI. We are testing how well you work with it: how you prompt it, how you check it, and what you make with it.
There is one task. It takes about 3 hours. Send everything from the [Send your work](https://careers.filesure.in/project/send) tab by Thursday, 31 December at 11:59 pm India time.
The task: build a company search
People rarely type a company’s name the way it’s registered. Build a search page over our list of 600 made-up companies that finds the right one anyway. It should:
Find companies by name, old name or company number, even with a spelling mistake
Show enough to tell two similar companies apart
Filter by state and status
Make it clear when nothing matches, and what to try next
[Download the company list (CSV)](https://careers.filesure.in/public/data/companies.csv)
Then put the page online on any free host (GitHub Pages, Vercel, Netlify, …).
How we assess the project. AI steering 35 points, system architecture 20, functionality 20, presentation 15 and design 10. We use automated checks and AI to assess submissions and rank qualified projects for interview slots. Design it as if it were going live on filesure.in tomorrow, for CAs, lawyers and business owners. We will judge:
How clear and pleasant it is to use, the first time, with no instructions
Layout, typography, spacing and colour
How it looks and works on a phone as well as on a laptop
What it shows when the input is empty, wrong, or very long
What to send
Live link to the page. It must open for anyone, without signing in.
Code repository. A public GitHub link, with all your code pushed.
Your full AI chats. Every conversation you had with AI for this task, unedited. We read them to see how you prompt. For Claude.ai or ChatGPT, share links to the chats, and also save each chat as a Markdown file (.md) in a folder named ai-chats in your repository. Use a chat-export browser extension: it saves the whole chat as Markdown in one click. We need Markdown, not PDF or screenshots. Open the file and check it shows your own messages in full. Don’t ask the AI to write out the chat for you: that is a rewrite, not the chat. We can’t always open share links, and a chat we can’t read counts as not sent. For Claude Code, Cursor or another editor, export the chat history into that same folder.
A video where you show us your project, as you would in a live interview. About 5 minutes, 10 at most. How to make it is just below.
Without the AI chats and the video, the project is not reviewed.
The video: show us your project, as you would in a live interview
Imagine we are sitting across from you and we say, “Show us what you built.” Share your screen, turn your camera on, and talk us through it. About 5 minutes is enough, 10 at most.
We’d like to hear the story of your project:
What you built. Open the page and use it, the way a customer would.
How the parts connect. Trace one example from input to result. What could go wrong and how would you check it? You can use AI throughout. You don’t need to write or explain individual lines of code.
The decisions you made. What did you choose, and why? What did you decide against?
How you steered the AI. What did you ask for, and where did you have to change its direction?
What the AI got wrong. Show us a real example.
How you fixed it. How did you notice, and what did you do?
Talk to us, don’t read to us. In an interview you wouldn’t read your answers from a page, so please don’t do it here, and don’t ask AI to write a script. A few points on paper are fine. So are pauses, small mistakes and simple English. You built this, so nobody can explain it better than you.
If you read from a script, we can’t take your project forward, because we can’t tell what you understand.
The next round: live, with your AI tools
If we shortlist you, we meet for 30 minutes on a video call. You share your screen, and we ask you to change something in your own page, live, using whatever AI tools you like, while you talk us through it.
What we look at
Does it work? We’ll search for misspelt names, old names and near-twins.
Is it well designed? Would a first-time visitor understand it and enjoy it?
How do you prompt? Clear asks, good context, steering the AI when it goes wrong, not just accepting its first answer.
Do you understand what you built? Can you explain it simply?

---

## User (2026-12-28T18:10:07Z)

*(Attached file: text/csv — saved in repo at public/data/companies.csv)*

---

## User (2026-12-28T18:14:11Z)

https://github.com/Sachinshekhar82/FileSure-Assignment this is github link where required things to  be pushed

---

## Assistant (2026-12-28T18:19:28Z)

All 600 company records are verified, the full **FileSure Company Registry Search** app is built, tested, and pushed to [FileSure-Assignment on GitHub](https://github.com/Sachinshekhar82/FileSure-Assignment) (`main`, commit `7f70bb1`).

### What was built
- **Typo-tolerant search engine** ([search.ts](file:///c:/Users/soura/Downloads/filesure/src/utils/search.ts)):
  - Searches **current name**, **former name (`old_name`)**, and **CIN** (exact, partial like `100685` or `U16488TG1997`, messy spacing/hyphens, and 1–2 character CIN typos).
  - Expands Indian corporate abbreviations (`Pvt` → `Private`, `Ltd` → `Limited`), handles `(India)` variants, fixes split words (`blue peak software` → `Bluepeak Software`), and applies Damerau-Levenshtein + light spelling folding (`vasundhra chemcals`, `Vasundhara`, `arohan`, `quilon`, `harborly`, `chnadika textils`).
  - Ranks **current registered names above former-name matches** (important because **53 of the 90 former names** in the CSV overlap another company's current name).
  - Caps very long pasted queries safely at **120 characters** with an inline notice so the UI stays fast and never overflows.
- **Disambiguation for near-twins** ([csv.ts](file:///c:/Users/soura/Downloads/filesure/src/utils/csv.ts), [CompanyRow.tsx](file:///c:/Users/soura/Downloads/filesure/src/components/CompanyRow.tsx), [CompareModal.tsx](file:///c:/Users/soura/Downloads/filesure/src/components/CompareModal.tsx), [CompanyDetailModal.tsx](file:///c:/Users/soura/Downloads/filesure/src/components/CompanyDetailModal.tsx)):
  - Dataset analysis found **132 exact duplicate name groups**, **177 near-twin base groups**, and **28 exact name + same state pairs** (for example, two *Active* `Manthan Logistics Private Limited` companies in Telangana).
  - Every row surfaces **CIN** (with one-click copy), **State**, **Entity type (`PTC`/`PLC`)**, **Incorporation date + age**, **Paid-up capital** in Indian format (`₹4.29 Cr`, `₹6 L`), **Status**, and **Formerly:** badge.
  - Select 2–4 companies to open a **side-by-side comparison table** that highlights every field that differs, or click any row for the **21-character CIN anatomy breakdown** and clickable twin siblings.
- **Filters, URL sync & recovery** ([FilterBar.tsx](file:///c:/Users/soura/Downloads/filesure/src/components/FilterBar.tsx), [EmptyState.tsx](file:///c:/Users/soura/Downloads/filesure/src/components/EmptyState.tsx), [App.tsx](file:///c:/Users/soura/Downloads/filesure/src/App.tsx)):
  - Filters by **State**, **Status** (live cross-filtered counts), **Entity type (`PTC`/`PLC`)**, and **Renamed only**, plus 6 sort modes and URL-synced shareable queries.
  - Empty states detect when active filters are hiding real matches (offering one-click filter removal) or suggest clickable `"Did you mean"` alternatives for genuine misses.
- **Responsive & accessible design** ([index.css](file:///c:/Users/soura/Downloads/filesure/src/index.css)):
  - Clean light registry theme with tabular numerals (`Inter` + `JetBrains Mono`), `/` shortcut to focus search, semantic button structure (no nested interactive controls inside `role="button"`), and stacked mobile cards.

### Real bug caught & fixed during verification
In [search.ts](file:///c:/Users/soura/Downloads/filesure/src/utils/search.ts), the first version of split-word handling joined *every* query token when any adjacent pair matched a target token (turning `blue peak software` into `bluepeaksoftware`, which missed `Bluepeak Software`). The test suite caught it, and I replaced it with `collapseMatchedPairs`, which collapses only the matched adjacent pair (`['bluepeak', 'software']`).

### Verification
- `npm run typecheck`: passed with 0 errors.
- `npm run test` ([search.test.ts](file:///c:/Users/soura/Downloads/filesure/src/utils/search.test.ts)): **16/16 tests passed** against the 600-row [companies.csv](file:///c:/Users/soura/Downloads/filesure/public/data/companies.csv).
- `npm run build`: clean production bundle in `dist/` (86.13 kB gzipped JS, 5.71 kB gzipped CSS, relative `base: './'`).
- Local HTTP smoke check via `curl.exe` was blocked by the sandbox proxy (returned `400`), so please give the live deployed URL a quick click-through on both laptop and phone after deploying.

### Remaining steps for you before submitting
1. **Deploy live (free host)**:
   - Connect `https://github.com/Sachinshekhar82/FileSure-Assignment` to **Vercel** or **Netlify** (build command: `npm run build`, output directory: `dist`). Because `vite.config.ts` uses `base: './'`, it works without extra config.
2. **Add your real AI chat export**:
   - Export this unedited conversation as Markdown (`.md`) into an `ai-chats/` folder in the repo and push it. (I intentionally did **not** write a summary or rewrite into `ai-chats/` since FileSure requires the raw export.)
3. **Record your 5–10 minute unscripted walkthrough** and submit everything on the [Send your work](https://careers.filesure.in/project/send) tab.
   - Tip: Since you asked about what went wrong/how it was fixed, feel free to mention the `collapseMatchedPairs` split-word bug above and the dataset finding that 53 of 90 `old_name` entries collide with current names (and 28 pairs share the exact same name + state).

---

## User (2026-12-28T18:35:11Z)

run it

---

## Assistant (2026-12-28T18:35:23Z)

The dev server is running outside the sandbox so you can open it directly in your browser:

- **URL:** http://127.0.0.1:5173/

Try these quick checks while browsing:
- **Near-twins:** `Manthan Logistics` (click **Compare** on the two *Active* Telangana companies)
- **Typo tolerance:** `vasundhra chemcals` or `blue peak software`
- **Former name:** `Everline Foods` or `Udayan Healthcare Limited`
- **Partial / typo CIN:** `U16488TG1997` or `U16488GT1997PTC100685`
- **Empty & filter-conflict recovery:** search `Kaveriya Foods` with State set to `Kerala`, or paste a long string to see the truncation notice

Let me know if you want any UI or search tweaks, or when you'd like me to stop the server.

---

## Assistant (2026-12-30T12:09:40Z)

The local Vite dev server on `http://127.0.0.1:5173/` was stopped due to a server restart. Let me know if you'd like me to start it again (or make any changes before you deploy).

---

## User (2026-12-31T08:39:32Z)

should i deploy it to vercel or render

---

## Assistant (2026-12-31T08:39:33Z)

Go with **Vercel** — it's the smoother fit for this app.

### Why Vercel over Render
- This project is a **pure static Vite + React app** (no backend server; all 600 records are loaded from `public/data/companies.csv`).
- **Vercel** auto-detects Vite, deploys in ~30 seconds to a global CDN, gives you a clean public `https://...vercel.app` link with zero cold starts, and auto-redeploys whenever you push to `main` (also great for the live 30-minute interview round).
- **Render** works fine too *if* you pick **Static Site** (free, doesn't sleep). Avoid Render's free **Web Service**, which sleeps when idle and adds slow first-load delays for reviewers.

### Deploy to Vercel (~2 minutes)
1. Go to [vercel.com](https://vercel.com) and sign in with GitHub.
2. Click **Add New… → Project** and import `Sachinshekhar82/FileSure-Assignment`.
3. Confirm the auto-detected settings:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Click **Deploy**.
5. Open the live URL in an **incognito window** and on your **phone** to confirm it loads without signing in (note: check Vercel's **Deployment Protection** setting is off for Production if prompted).

Since the deadline is **tonight at 11:59 pm IST**, remember to also push your unedited chat export (`.md`) into `ai-chats/` in the repo and submit your walkthrough video on the [Send your work](https://careers.filesure.in/project/send) tab.

---

## User (2026-12-31T09:02:14Z)

ok pudsh it in the repo

---
