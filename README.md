# Fieldnotes — Privacy law study

A lightweight, local-first MCQ simulator for **Advanced Foundations of Law and
Privacy Regulation**. It runs as a static website; no build step or external
service is required.

**Try it online:**
[Open the live simulator](https://ikwz07.github.io/privacy-law-mcq-simulator/)

## Run it

Open `index.html` in a modern browser, or serve this directory with any static
file server. For example:

```sh
python3 -m http.server 4173
```

Then visit `http://localhost:4173`.

## Study tools

- **Spaced review:** answer, read the reasoning, and rate recall as Again, Hard,
  Good, or Easy. A lightweight SM-2-style scheduler sets a due time and keeps
  review history in browser storage.
- **First pass:** work through unseen cards and build a review schedule.
- **Exam practice:** answer a shuffled set without feedback, then review the
  score, explanations, and cited textbook pages. Missed answers return sooner.
  Two 20-question mock exams follow the textbook's printed lists.
- **Chapter practice:** choose any of the nine course chapters for first-pass,
  due-review, or exam study. First-pass questions follow the source order.
- **Course guide:** review article maps, key GDPR provisions, application dates,
  common distinctions, the exam checklist, and all 14 case-study prompts with
  their supplied model answers and strong-answer points.
- **Your questions:** add MCQs by hand or import JSON / CSV. JSON accepts either
  a question array or `{ "questions": [...] }`; each question needs `question`,
  four `options`, and `answer` (0–3 or A–D). CSV headers are
  `question,optionA,optionB,optionC,optionD,answer,explanation,topic,source`.
  Export your custom questions from the question bank to back them up.
- **Question bank:** search and filter the 175 textbook MCQs by chapter, inspect
  PDF IDs, pages, answer explanations, authority references, and source labels.
  Four source items without a reliable single answer remain explicitly unscored;
  they do not affect accuracy statistics.

Progress and custom questions are stored in the browser's `localStorage` on this
device; they are not sent to a server. Clearing browser data clears that saved
state. Export custom questions periodically if you need a backup. Browser
storage may be unavailable in private or restricted browsing modes.

## Source and scope

The supplied _Advanced Foundations of Law and Privacy Regulation — Exam Edition
2026–27_ is represented systematically: all **175 textbook MCQs** with their
four options, supplied answer keys, explanations, authorities, source labels,
and PDF page references; all **14 case-study prompts**, model answers, and
strong-answer checklists; and both printed 20-question mock exams. A separate
set of 64 clearly identified supplemental cards remains available.

Four MCQs (Q002, Q010, Q076, and Q077) are flagged by the source as ambiguous or
invalid. They remain available for study, but are not assigned an invented
answer and are excluded from scored accuracy. The reference guide condenses key
article routes, dates, and distinctions from the supplied course material; the
PDF remains the full source. Verify legal dates and rules against the current
official text. This simulator is educational material, not legal advice.

## Checks

Run the study-logic and full-source-bank tests with:

```sh
deno test --allow-read tests/study.test.js
deno check src/main.js tests/study.test.js
```
