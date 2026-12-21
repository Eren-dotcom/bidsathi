# BidSathi — autonomous tender agent for MSMEs
Zyrelyx Global AI Hackathon entry. Zero-dependency web app, runs fully in browser.
## Run
`python3 -m http.server 8941` → http://localhost:8941
## Test
`node tests/test_bidsathi.js` (13 tests)
## How it works
1. **Extractor** — deterministic parser pulls title, organisation, EMD, turnover, experience, deadline, category, certification from tender text (seeded samples or paste your own).
2. **Checker** — compares against your MSME profile, names every disqualifier, GO/NO-GO + score.
3. **Drafter** — bid pack with eligibility statement, pricing (cost+margin+GST), document checklist.
4. **Human approval gate** — export locked until a human approves; hash-chained audit trail records analyse/approve/reject/export.
5. **Eval dashboard** — extractor scored live against 6 labelled sample tenders (36 fields).
## Honest limits
Seeded tenders are labelled demo data, not live GeM/CPPP feed. Extractor is rule-based (no LLM) and expects labelled fields. No auto-submission to any portal — by design.
