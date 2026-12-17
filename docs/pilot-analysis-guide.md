# DyslexiRead Pilot Analysis Guide

Use this guide to summarize completed [observation sheets](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/user-testing-observation-sheet.md) and [feedback forms](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/user-testing-feedback-form.md) into [docs/pilot-results.md](file:///d:/CODING/societal/DyslexiRead/DyslexiRead/docs/pilot-results.md).

---

## 1. Ground Rules for Honest Analysis

1. **No invented data:** Only record numbers and notes directly observed or written by participants.
2. **Separate behaviour from opinion:**
   - Put what participants *actually did* (clicks, hesitation, errors, task failures) in **Sections 2 & 3**.
   - Put what participants *said or rated* (1–5 scores, preferences, requests) in **Sections 4 & 5**.
3. **Avoid overclaiming:**
   - Do **not** claim DyslexiRead improves reading speed or comprehension (this pilot tests usability, not reading performance).
   - Do **not** treat 5–10 participants as statistically representative.
   - Do **not** collect or infer medical diagnoses.

---

## 2. Formulas

### Task Completion Percentages (per task)
For a task attempted by `Total Attempted` participants:

- **Independent Completion Rate (%):**
  ```text
  (Completed Independently / Total Attempted) × 100
  ```
  *Example:* If `6` of `8` participants completed Task 5 without hints: `(6 / 8) × 100 = 75%`.

- **Overall Completion Rate (%):**
  ```text
  ((Completed Independently + Needed Help) / Total Attempted) × 100
  ```
  *Example:* If `6` completed independently and `1` needed a hint out of `8`: `((6 + 1) / 8) × 100 = 87.5%`.

### Average Ratings (1–5 scale)
Exclude any `N/A` or blank responses from the denominator `n`:

```text
Average Rating = (Sum of numeric 1–5 ratings) / n
```
*Example:* If 7 participants rated Reading Guide as `5, 4, 4, 5, 3, N/A, 4`:
- `n = 6` (exclude `N/A`)
- `Sum = 5 + 4 + 4 + 5 + 3 + 4 = 25`
- `Average = 25 / 6 = 4.2` (round to 1 decimal place)

---

## 3. Grouping Qualitative Findings

1. **Tally repeated issues:** Group similar observations (e.g., *"couldn't find Reading Guide drag handle"* or *"didn't realize text must be selected first for TTS"*) and record how many participants (`X of N`) experienced each.
2. **Note severity:** Flag any issue that caused a task failure or required moderator help as higher priority than minor cosmetic preferences.

---

## 4. Deciding What to Fix Before v1.0 vs. Defer

| Category | Criteria | Action |
| :--- | :--- | :--- |
| **Change before v1.0** | Repeated task failures (`< 75%` independent completion), confusing control labels, or functional bugs (e.g., styles not restoring, TTS errors) | Fix and re-test before v1.0 release |
| **Defer** | Requests for out-of-scope features (AI summarization, PDFs, cloud accounts/TTS, dictionary) or isolated 1-person preferences | Log in backlog for post-v1 consideration |
