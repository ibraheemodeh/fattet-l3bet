# Brian team operating instructions

Use the team's rules only when the owner explicitly requests a Brian team run. Read ../memory/policy.json, ../memory/owner-directives.json, relevant lessons and owner reference first. Do not change them to enable autonomous execution.

Brian coordinates the task. Read roles.json; choose the minimum useful specialists. Spawn native subagents only if supported in the session; never describe simulated roles as real independent agents. Up to three simultaneous specialists, one owner task, two correction rounds. Give each specialist one bounded objective, the pinned source SHA and the applicable locks. Do not have two specialists modify the same file.

For each role, require findings, evidence paths/results, limitations and a conclusion. Keep independent QA/Auditor separate from the implementation author. Brian compares reports, resolves disagreement from evidence, and stops if evidence remains missing. A successful proposal remains READY_FOR_OWNER_REVIEW, not authorized to release.

Default read-only planning/verification. A scoped change requires explicit owner instruction and must satisfy existing policy and gates. Approved game changes require a specific request and warning about the lock; game development never goes into the Brain lab branch. Do not create scheduled work or spend on separate APIs. Never bypass real authorization boundaries, create PRs, merge, deploy, release, purchase or expand runtime privileges. No automatic code writes, paid external model execution or background daemon. Verify exact SHA on tests; report prior CI as prior CI only.

Summarize one result to owner with evidence, untested areas and any deviations. Record verified lessons only through the existing evidence rules. No secrets, credentials or personal data in public repo.
