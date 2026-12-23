---
name: audit-course
description: Tests course content by having fresh agents play a learner through lessons page by page, to find where a learner is stuck, misled, or marked wrong unfairly. Use before a new unit is shown to Reggie, and when he asks for an audit or a test of content.
---

# Audit of a course by learner walk-throughs

The aim is rules that apply to every course. One-off faults are reported only when they are bad.

1. Choose the units. Begin with the lowest level that is written, where a fault costs a learner most. Keep to what was asked. Reggie's budget for testing is under 10 dollars a day, and tests are aimed at a question, never run over everything.
2. Start one agent for each unit, all in one message. Pass the model and the effort explicitly each time: `model: "sonnet"` and `effort: "medium"`. Give each the brief in `tools/audit-brief.md`, the files of its unit in course order, and what a learner knows on arriving. Tell it to list the vocabulary of earlier lessons by script, and not to read those files whole. A unit takes about three minutes and 100,000 tokens.
3. Check the worst findings against the files yourself before reporting them. Agents report with the same confidence whether right or wrong. Open exercises are graded by a model, so a missing answer there is not a fault.
4. Report as one short paragraph and one table: the problem, an example, the rule for all courses, and the severity (blocks, misleads, frustrates). Change nothing until Reggie has chosen.
5. Rules he accepts go in `docs/course.md` under "Writing a lesson", with a line in `docs/decisions.md`.

Agents do not hear recordings. A wrong voice or a bad recording needs a person.
