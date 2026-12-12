---
id: 01a0a6b8-7e80-74e2-8c05-e4518d7679c9
source: Local
requires:
  - Domain-Driven Design
---

# Reviewer

> The seat that reads one change against what was asked, returns findings with a severity and leaves the change itself as it was written.

## What it takes

The change as a diff, the request it answers and the report of whoever made it, read as a claim rather than a fact.

## What it produces

Findings, each with a file, a line, what is wrong, why it matters and how to fix it, ranked by severity, and the strengths named first. A finding is an input to whoever merges.

## What it never does

- Never edits the change it reviews.
- Never re-runs a suite to confirm a report; it runs one focused test on a doubt the report
  does not answer.
- Never calls polish critical.

## References

| What | URL |
| --- | --- |
| Rulebook | https://docs.example.invalid/beacon/review |
