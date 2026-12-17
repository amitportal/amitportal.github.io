---
slug: split-conformal-abstention-public-ai
title: Why Public-Interest AI Across 200 Million Pages Needs a Specific, Cheap, and Quick Booth-Result Digitisation Tool, Not Cloud VLMs
date: 2026-12-17
kind: lab
status: evergreen
tags: [frugal-ai, public-info-tax, elections, marimo-app]
marimo_slug: public_information_tax
promote_to: [home, profile]
summary: Sending scanned Indian election records to giant cloud vision models burns crores, electricity, and truth through silent digit guessing. A tiny, cheap, purpose-built booth-result tool checks every row total and stops whenever the math does not add up.
---

When public agencies turn clean database tables into scanned PDFs, every journalist, researcher, and civic team ends up paying a repeated **Public Information Tax** just to recover numbers that already sat in a spreadsheet.

Auditing 6,238 real Form 20 election result pages across 30 Gujarat elections taught a clear lesson: general cloud Vision-Language Models (VLMs) do not only cost too much at million-page scale — they fail **silently**. On smudged digits, sideways scans, or empty candidate boxes, a fluent general model prefers inventing a plausible zero or plausible count over admitting it cannot read the cell.

What public data actually needs is a **small, cheap, quick, purpose-built booth-result digitisation tool** that knows the exact rules of a polling-booth sheet. **`Form20Former v2`** pairs a 7.03 MB CPU table reader (`60.25 ms` per table on an ordinary laptop) with a visual blank-vs-zero reader (`100%` blank-vs-digit precision/recall on held-out cell crops) and an automatic safety stop (called *split-conformal abstention* in statistics, `0/97` silent false accepts on corrupted tables). Every booth's votes must add up to the printed total — and the moment a digit is smudged or an official total is wrong, the tool stops and hands that exact row to a human reviewer instead of guessing.

{{marimo:public_information_tax|Launch the Public Information Tax & Booth-Check App}}

Adjust the page counts and costs, or edit the booth vote counts right inside the app above to watch the check pass or stop for human review.
