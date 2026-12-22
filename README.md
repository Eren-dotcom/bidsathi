# BidSathi — tender agent for MSMEs (Zyrelyx Global AI)

MSMEs lose tenders before bidding: eligibility buried in PDFs, EMD/turnover
traps, deadlines missed. BidSathi extracts tender terms, checks them against
your profile naming every disqualifier, drafts the bid pack with pricing, and
stops at a human approval gate with a hash-chained audit trail. Nothing
auto-submits.

**Live:** https://eren-dotcom.github.io/bidsathi/ ·
**Devpost:** https://devpost.com/software/bidsathi ·
**Demo video:** https://youtu.be/aFVcX90yT_8

![BidSathi live UI — Sample A extracted, GO verdict at 100% checks pass, eval 36/36](screenshot.png)

## Judge path (60 seconds)
1. Open the live link — seeded Sample A (municipal LED lights) is already
   extracted and checked: **GO, 100% checks pass**, every check named.
2. Switch the sample to **Sample C — Highway signage (large)** — verdict flips
   to NO-GO with each disqualifier listed (turnover, experience, EMD, category).
3. Change cost / margin / GST — the draft bid pack reprices live.
4. Try **Export bid pack** before approving (blocked), then approve and export —
   the file carries the hash-chained audit trail. Eval dashboard at the bottom
   scores the extractor live.

## Verified numbers (rerun 2026-12-22)
| Claim | Result |
|---|---|
| Automated tests | **21/21 pass** — `node tests/test_bidsathi.js` |
| Extractor eval | **36/36 labelled fields (100%)** across 6 seeded sample tenders, scored live in the UI |
| Sample A verdict | GO, 6/6 checks pass against the default MSME profile |
| Sample C verdict | NO-GO, disqualifiers named individually |
| Backend / LLM / network | None. Deterministic parser, zero dependencies, runs fully in the browser |

CI runs the same test command on every push (`.github/workflows/test.yml`).

## How it works
1. **Extractor** — deterministic parser pulls title, organisation, EMD, turnover,
   experience, deadline, category and certification from tender text (seeded
   samples or paste your own; Indian-format money like `Rs 3,20,00,000`, `Rs 42 lakh` and `Rs 1.5 crore`
   parses correctly; `EMD: 2% of value` is never read as Rs 2).
2. **Checker** — compares against your MSME profile, names every pass and
   disqualifier, GO/NO-GO + score. Deadlines under 3 days are flagged too tight.
3. **Drafter** — bid pack with eligibility statement, pricing
   (cost + margin + GST), document checklist.
4. **Human approval gate** — export stays locked until a human approves;
   a hash-chained audit trail records analyse / approve / reject / export and
   detects tampering (covered by tests).
5. **Eval dashboard** — extractor scored live against 6 labelled sample tenders
   (36 fields).

Seeded sample deadlines are relative to today, so the GO/NO-GO demo reads the
same whenever it is judged.

## Run
```bash
python3 -m http.server 8941   # open http://localhost:8941
# or just open index.html in a browser
```

## Test
```bash
node tests/test_bidsathi.js   # 21 tests: extractor, eval, held-out formats (lakh/crore, DD/MM/YYYY, label variants), GO/NO-GO, pricing, audit chain
```

## Honest limits
- Seeded tenders are labelled demo data, not a live GeM/CPPP feed. The 36/36
  eval is on those same labelled samples (a regression check, not a held-out
  benchmark); held-out format variants are covered in the test suite instead.
- The audit chain is an FNV checksum chain — tamper-evident against casual
  edits, not a cryptographic signature.
- The extractor is rule-based (no LLM) and expects labelled fields
  (`EMD: …`, `Minimum Turnover: …`); free-form PDF text is not parsed yet.
- No auto-submission to any portal — by design; the human gate is the point.
- `bidsathi-demo.mp4` (49s) is an animated explainer, not a screen recording;
  `screenshot.png` is a live UI capture.
- Next: GeM/CPPP ingestion, PDF OCR, Hindi UI, deadline reminders.

MIT licensed — see `LICENSE`. Devpost submission text: `SUBMISSION.md`.
