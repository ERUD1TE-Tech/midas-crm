# Deferred Decisions

> Judgment calls the autonomous steward hit that aren't safety/authority blockers —
> just questions only the user can really answer (e.g. "is this a variant or a
> duplicate?", "which direction does this belong to?"). Per the autonomy rule
> (`.claude/rules/autonomy.md`) and the steward skill's own "Deferred Decisions"
> section: don't stop for these. Log the question, make a reasonable
> clearly-labeled default assumption, proceed, and let the user resolve it later.
> This file is the durable record — a chat/channel message is the notification,
> this table is the source of truth for what's still open.

Fields: `id`, `question`, `context` (what work depends on the answer),
`assumption_made` (what the steward proceeded with), `affected` (files/components
built on the assumption — revisit these if the resolution differs), `status`
(open/resolved), `resolution`, `date`.

| id | question | context | assumption_made | affected | status | resolution | date |
|---|---|---|---|---|---|---|---|
