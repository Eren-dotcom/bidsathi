# BidSathi — Zyrelyx submission text
**Pitch:** MSMEs lose tenders before bidding — eligibility buried in PDFs, EMD/turnover traps, deadlines missed. BidSathi is an autonomous agent that extracts tender terms, checks them against your profile naming every disqualifier, drafts the bid pack with pricing, and stops at a human approval gate with a hash-chained audit trail.
**What it does:** paste tender text (or seeded samples) → extracted fields table → GO/NO-GO checker → draft bid pack + cost/margin/GST pricing → human approve/reject → export. Eval dashboard scores extractor on labelled samples live.
**Built:** zero-dep HTML/CSS/JS, deterministic parser (no LLM, nothing leaves browser), 13 node tests.
**Honest limits:** seeded samples are demo data; no live portal feed or auto-submission (human gate by design); rule-based extraction expects labelled fields.
**Next:** GeM/CPPP ingestion, PDF OCR, Hindi UI, deadline reminders.
Links: live https://eren-dotcom.github.io/bidsathi/ · repo
https://github.com/Eren-dotcom/bidsathi · demo video https://youtu.be/aFVcX90yT_8
(49s animated explainer; screenshot.png in the repo is a live UI capture) ·
Devpost https://devpost.com/software/bidsathi. Deadline Dec 31, 2026 20:45 IST.
Verified 2026-12-22: 13/13 tests, extractor eval 36/36 labelled fields.
