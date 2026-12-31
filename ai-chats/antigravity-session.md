1.Act as a senior frontend engineer and product architect.

I am building a company search application for a FileSure internship assessment. FileSure is a platform for accessing Indian company and LLP records. The target users are Chartered Accountants, lawyers and business owners.

The supplied companies.csv contains 600 synthetic company records with these columns:

company_number
name
old_name
state
incorporated
status
paid_up_capital_inr

The application must:
1. Search by registered company name, previous name and company number.
2. Handle spelling mistakes, incomplete names, case differences, punctuation and common company abbreviations.
3. Distinguish companies with identical or similar names.
4. Filter by state and registration status.
5. Handle empty queries, invalid queries, long queries and no-result situations.
6. Work well on mobile and desktop.
7. Be publicly deployable without authentication.

Assessment weights:
AI steering: 35
System architecture: 20
Functionality: 20
Presentation: 15
Design: 10

Use React, TypeScript, Vite, Tailwind CSS, Fuse.js, Papa Parse, Lucide React and Vitest.

Prefer a simple client-side architecture because there are only 600 records. Do not introduce a database, backend, authentication or external AI API unless genuinely necessary.

First inspect the actual CSV and report:
- Column types
- Missing values
- Duplicate company names
- Unique company numbers
- Available states and statuses
- Potential search edge cases
- Proposed architecture
- Search ranking strategy
- Component structure
- Testing strategy

Do not implement the application yet. Present the plan first so I can review your decisions.

Keep the architecture understandable enough for me to explain and modify during a live interview.
2.Proceed with the approved client-side architecture.

Initialize a React + TypeScript application using Vite and configure Tailwind CSS using compatible package versions.

Install Fuse.js, Papa Parse, Lucide React and Vitest. Add any necessary TypeScript definitions.

Use the following modular folder structure:

public/
  data/
    companies.csv

src/
  components/
    Header.tsx
    SearchBar.tsx
    SearchFilters.tsx
    CompanyCard.tsx
    SearchResults.tsx
    EmptyState.tsx
    Pagination.tsx
    Footer.tsx
  hooks/
    useCompanies.ts
    useCompanySearch.ts
  lib/
    csvParser.ts
    normalize.ts
    searchEngine.ts
    formatters.ts
  types/
    company.ts
  tests/
  App.tsx
  main.tsx
  index.css

ai-chats/
README.md

Preserve the original CSV without modifying any company records.

Use company_number as the unique identifier, not the company name.

Create appropriate npm scripts for development, production build, linting and testing.

Do not overengineer the project. Avoid Redux, unnecessary global state and unnecessary abstractions.

Run the application locally and resolve initialization errors. Explain the purpose of each major folder and list the files created.

3.Implement the data ingestion layer.

Load the original companies.csv using Papa Parse and convert every valid row into a strongly typed Company object.

Use these properties:
- companyNumber: string
- name: string
- oldName: string or null
- state: string
- incorporated: string
- status: string
- paidUpCapitalInr: number

Requirements:
1. Preserve all 600 company records.
2. Preserve duplicate company names as separate entities.
3. Handle blank old_name values safely.
4. Trim unnecessary whitespace.
5. Validate required fields.
6. Validate company numbers for uniqueness.
7. Derive available states and statuses dynamically from the dataset.
8. Handle CSV loading and parsing errors gracefully.
9. Load the dataset once rather than fetching it on every search.
10. Use Vite-compatible asset paths that work in production.

Implement useCompanies with loading, success and error states.

Add formatting utilities for Indian currency and readable incorporation dates.

Do not change the underlying source data.

Write tests for missing old names, invalid rows, duplicate names, numeric conversion and successful parsing.

Run the tests and verify that all 600 supplied records are available.

4.Implement a pure and independently testable query normalization module.

Company names can be entered in different forms, so normalization should handle:

- Uppercase and lowercase
- Leading and trailing spaces
- Repeated whitespace
- Punctuation
- Common abbreviations
- Pvt Ltd versus Private Limited
- Ltd versus Limited
- PVT. LTD. versus Private Limited

Preserve meaningful company-name tokens such as India, Industries, Technologies and other distinguishing words.

Do not aggressively remove words that could distinguish two different companies.

Maintain original display names separately from normalized searchable names.

Implement a separate normalization function for company registration numbers:
- Convert to uppercase.
- Remove accidental whitespace and separators.
- Preserve meaningful letters and digits.

Avoid applying company-name abbreviation rules to registration numbers.

Handle blank strings, null previous names, Unicode characters and unusually long input safely.

Create unit tests demonstrating the normalization behavior.

Explain which transformations are safe and which transformations could create false matches.
5.
Implement the core search engine in src/lib/searchEngine.ts.

Use a hybrid ranking approach rather than relying entirely on Fuse.js.

Search across:
- Registered company name
- Previous company name
- Company registration number

Implement these relevance priorities:

1. Exact normalized company number match.
2. Exact normalized registered company name.
3. Exact normalized previous company name.
4. Strong prefix or complete-token matches.
5. Substring and multi-token matches.
6. Fuzzy registered-name and previous-name matches.
7. Carefully controlled fuzzy registration-number matches.

Use Fuse.js for typo-tolerant matching, but tune its threshold using actual dataset examples.

For short queries, restrict fuzzy matching to avoid irrelevant results.

For registration numbers, prioritize exact and prefix matching. For sufficiently long identifier-like queries, allow a tightly constrained edit-distance fallback for a single spelling mistake.

Never silently autocorrect a company number or claim a fuzzy identifier is exact.

Return a typed SearchResult containing:
- Company record
- Relevance score
- Match type
- Matched field
- Matched value
- Whether the match is approximate

Preserve all records with identical names. Deduplicate only by companyNumber when combining results from different matching strategies.

Use deterministic tie-breaking.

Build the search index once after loading the data. Do not rebuild it on every keystroke.

Apply state and status filters without incorrectly truncating the candidate set before filtering.

Keep search logic independent of React components.

Add tests for exact matches, old-name matches, spelling mistakes, abbreviations, duplicate names, company numbers, unrelated queries and combined filters.

Explain the ranking algorithm and why it is suitable for 600 company records.
6.
Implement useCompanySearch and connect it to the data-loading layer.

Manage:
- Search query
- Selected state
- Selected status
- Current page
- Ranked results
- Result count
- Search state

Use React hooks and derived state. Avoid Redux.

Implement a short debounce for text input only if useful. Keep typing responsive and avoid displaying stale results.

Requirements:
- Empty query displays a helpful initial state with search examples and an option to browse all companies.
- Filters can be used independently of a text query.
- State and status filters combine using AND logic.
- Reset pagination when the query or filters change.
- Support 10 results per page.
- Provide clear search and reset-filter actions.
- Keep search results deterministic.
- Handle extremely long input without freezing the interface.
- Do not silently truncate queries into misleading matches.
- Avoid unnecessary index rebuilding or repeated CSV parsing.

Support URL query parameters for search, state and status so searches can be bookmarked or shared.

Use safe URL encoding and handle invalid URL filter values gracefully.

Write integration tests for the search-state behavior.

7.Now build the complete production-quality frontend.

Design it as if it were going live on FileSure tomorrow for Chartered Accountants, lawyers and business owners.

Visual direction:
- Professional Indian corporate information platform.
- Clean white or off-white background.
- Deep navy typography and restrained teal accents.
- Modern, readable sans-serif typography.
- Consistent spacing and clear visual hierarchy.
- Subtle borders and minimal shadows.
- No unnecessary gradients, glassmorphism, decorative animations or oversized marketing sections.

Build:
1. Compact FileSure-inspired header with a simple brand wordmark.
2. Main heading: Find the right company.
3. Supporting text explaining searchable fields.
4. Prominent search input with search icon and clear action.
5. State and status dropdown filters.
6. Active filter indicators and clear-all action.
7. Search result count.
8. Responsive company result cards.
9. Pagination.
10. Minimal footer explaining that the assessment uses synthetic company records.

Each result card should show:
- Registered company name
- Company number with copy action
- Previous name when available
- Registration status
- State
- Incorporation date
- Paid-up capital in Indian currency format
- Match reason, particularly for previous-name and approximate matches

Ensure companies with identical names can be distinguished using their company number, state, incorporation date and capital.

Do not invent directors, financial statements, addresses or MCA documents that are not present in the dataset.

Use semantic HTML, accessible labels, visible keyboard focus, readable contrast and screen-reader-friendly result updates.

Keep the interface uncluttered. Make search the main focus.

Implement the components using the existing search engine rather than rewriting its logic inside the UI.

8. Review the application from the perspective of a first-time user who has received no instructions.

Improve these states:

1. Initial empty search:
Show a short explanation and clickable search examples taken from the actual dataset.

2. No matching company:
Clearly say that no matching companies were found.
Suggest checking the spelling, searching fewer words, trying the previous name or using the company number.

3. Results removed by filters:
Distinguish this from a query that has no matches at all.
Offer to clear the filters while preserving the search query.

4. Approximate results:
Show a subtle possible-match indicator.
Do not claim that approximate matches are verified exact matches.

5. Extremely long input:
Show a useful message and keep the interface responsive.

6. Data loading:
Use a lightweight loading state.

7. Data-loading failure:
Show a clear error and a retry action.

Add safe highlighting of matching text where appropriate. Do not use unsafe HTML injection.

Make the search input keyboard accessible and support Enter to search and Escape to clear when appropriate.

Do not add fake features or buttons that have no working functionality.

Test every state manually and report the outcome.
9.
Perform a responsive design and accessibility review of the existing application.

Test these viewport widths:
320px
375px
390px
768px
1024px
1440px

Check:
- No horizontal scrolling.
- Search bar fits small screens.
- Filter controls are easy to use on mobile.
- Long company names wrap correctly.
- Long company registration numbers remain readable.
- Company cards maintain a clear hierarchy.
- Pagination works on narrow screens.
- Buttons have adequate touch target sizes.
- Text contrast is readable.
- Keyboard navigation follows a logical order.
- Search results are announced appropriately to screen readers.
- Status information is not communicated through color alone.

Use CSS and responsive layout improvements rather than creating separate mobile and desktop applications.

If browser testing is available, inspect the actual rendered page at these sizes.

Report real issues before fixing them, explain each fix and verify the result.

Do not claim visual testing was performed if browser access is unavailable.
10.
Act as a QA engineer reviewing this company search application.

Inspect the actual CSV and create a comprehensive test suite using Vitest.

Use real records from the dataset, including:

Chandika Textiles Private Limited
Bluepeak Infra India Limited
Quillon Agro India Private Limited
Everline Foods Pvt Ltd
U91543WB1991PTC100411

Test:
1. Exact registered-name matching.
2. Case-insensitive matching.
3. Pvt Ltd and Private Limited normalization.
4. Partial company names.
5. Single-character spelling mistakes.
6. Previous-name matching.
7. Misspelled previous-name matching.
8. Exact company-number matching.
9. Lowercase company numbers.
10. Company-number prefix matching.
11. Single-character identifier mistakes.
12. Duplicate company names remaining distinct.
13. State filtering.
14. Status filtering.
15. Combined filters.
16. Empty queries.
17. Whitespace-only queries.
18. Completely unrelated queries.
19. Extremely long queries.
20. Special characters.
21. Null previous names.
22. Stable relevance ranking.
23. Pagination resets.
24. Invalid URL parameters.
25. Correct preservation of all 600 records.

Automatically identify at least one duplicate-name group from the actual CSV and verify that every distinct company number in that group is returned.

Add negative tests that check for irrelevant fuzzy results, not only positive tests.

Run the entire test suite, lint checks and production build.

Report actual test results, failures and limitations. Do not fabricate passing results or weaken assertions just to make tests pass.
Do not implement new features yet.

Act as an independent senior engineer reviewing the application critically.

Inspect the existing implementation, tests and actual dataset.

Look specifically for:
- Incorrect search ranking
- False positive fuzzy matches
- False negative search results
- Duplicate company records being lost
- Incorrect handling of previous names
- Registration-number matching errors
- Filtering and pagination bugs
- Stale search state
- Unnecessary index rebuilding
- CSV parsing issues
- Accessibility problems
- Mobile layout problems
- Deployment path problems

For every confirmed issue provide:
1. Exact reproduction steps.
2. Expected behavior.
3. Actual behavior.
4. Root cause.
5. A proposed minimal fix.
6. A regression test.

Separate confirmed defects from hypothetical risks.

Do not rewrite the entire application. Do not claim a defect exists without evidence.

Wait for my approval before applying fixes.

I reproduced the following issue:

Search input: [enter the actual query]
Expected result: [enter expected behavior]
Actual result: [enter observed behavior]

Investigate why this happens.

First identify the root cause in the current implementation and explain it in simple language.

Then implement the smallest correct fix without breaking existing search behavior.

Add a regression test that would fail before the fix and pass after it.

Run the affected tests and the complete test suite.

Show me which files changed, what changed and why.

Do not make unrelated design or architectural changes.
----
Create a professional README.md for the FileSure Company Search assessment based on the actual implemented application.

Include:
- Project overview
- Business problem
- Target users
- Implemented features
- Technology stack
- Local setup instructions
- Available npm commands
- System architecture diagram using Mermaid
- CSV schema
- Search normalization strategy
- Exact, partial and fuzzy ranking strategy
- Handling of previous names
- Handling of duplicate company names
- State and status filtering
- Empty-state behavior
- Testing instructions
- Actual test results
- Architectural trade-offs
- Known limitations
- Future scalability approach
- Deployment instructions
- AI usage and steering approach

Explain why a client-side architecture was selected instead of a backend.

Only document features that are actually implemented.

Do not fabricate performance numbers, test results, screenshots or AI conversations.

Create an ai-chats directory if it does not exist, with a short placeholder README explaining that authentic exported AI conversations will be added manually.

Do not generate or reconstruct AI chat transcripts.
---
Prepare this project for submission through a public GitHub repository.

Review the project for:
- Correct .gitignore
- No node_modules committed
- No secrets or credentials
- No unnecessary temporary files
- Complete source code
- Original companies.csv
- README.md
- Tests
- Package lock file
- ai-chats directory

Run npm run build and the complete test suite.

Initialize Git if it has not already been initialized.

Show me the Git status and suggest meaningful commit messages.

Do not fabricate commit history or push to an unknown repository.

Guide me through connecting my GitHub repository and pushing the code.

Use the repository name filesure-company-search.
---
