# Brian Team — quality-first pre-code review

A reusable manual ChatGPT/Codex collaboration workflow. Brian is the coordinating agent; seven specialist roles form a staged team: Researcher, Architect, Developer, Designer, QA, Auditor and Documentation. Use all seven for a pre-code product tree, up to three specialists in parallel (plus Brian). Research first, Architect drafts the entire tree, remaining specialists challenge it, Brian reconciles, then all seven review the exact final digest before an owner-facing proposal.

**This is not an autonomous service or a new AI model.** The actual AI execution is performed by the host session's native subagents if available. The local Ollama runner supports the same planning stages as simulated role prompts only; the policy, owner gate, game engine, workflows and deployment settings remain untouched. The team has no separate API key, paid API integration or recurring schedule. Hosted use is subject to the user's existing subscription limits and host support for delegation.

## Start a real team run

Open a ChatGPT/Codex task with access to this repository and branch, then send:

> أنت براين، قائد الفريق. اقرأ brain/team/AGENTS.md وbrain/team/roles.json وملفات سياسة وذاكرة براين على فرع brain/independent-lab. المهمة الواحدة: [اكتب المهمة المحددة]. شغّل وكلاء فرعيين حقيقيين بالأدوار السبعة على مراحل (حد أقصى ثلاثة بالتوازي): الباحث ثم المعماري وشجرة البرنامج كاملة ثم مراجعات المتخصصين ثم براين، وبعدها مراجعة السبعة لنفس النسخة النهائية. اعرض الشجرة الكاملة ورقمها وبصمتها وانتظر موافقتي الصريحة قبل أي برمجة. لا تغيّر شيئًا معتمدًا ولا تنفذ عمليات كتابة أو نشر أو شراء غير مأذونة. إذا لم تتوفر الوكلاء الفرعية، قل ذلك ولا تحاكِ فريقًا.

The host must actually provide native subagents; text role-play is not equivalent. A new session must read the same workflow/instructions again. Do not start an API integration or a scheduler as a fallback.

## Mandatory full-product plan

Use [PROGRAM-TREE.md](PROGRAM-TREE.md). No implementation until genuine explicit owner approval of the exact reviewed final version and separate scoped write permission. A report, local status or fixture does not authenticate approval. Every revision resets the seven final reviews.

## Evidence and review

- Brian pins the relevant source SHA before delegation, asks specialists to report against that exact SHA, and reads the applicable owner-approved reference. A game task uses the owner's authoritative source, not a stale lab checkout.
- Default work is read/analyze/propose/verify only. Explicit owner-approved work in a separate scoped workspace must still observe existing gates. Never modify an approved game except the specific change the owner explicitly authorizes. Never use Brian's branch to publish game changes.
- Assign distinct work; independent QA and Auditor cannot be the author of a proposed change. Brian may request up to two correction rounds before reporting a blocker.
- No write to GitHub, merge, deploy, release, purchase, network launch, scheduled run, or change to protected rules/approvals without separate authorization and existing controls. Policy files are not a substitute for actual access control.
- Reports must distinguish prior CI, new test evidence, independent review, untested claims and owner acceptance. Missing evidence, SHA drift, disagreement or scope breach means BLOCKED. Even a ready report is not owner approval.
- No secrets or personal data in this public repository. Do not store unaudited lessons as verified facts.

The pilot report is in [runs/2026-12-23-pilot.json](runs/2026-12-23-pilot.json); it records a real one-session three-subagent read-only review of the existing Brian lab.

`node brain/team/verify-run.cjs brain/team/runs/2026-12-23-pilot.json` validates the pilot report structure and conservative status. It does not prove agent identity, real tool execution, access permissions, test authenticity or owner approval. Evidence must be checked separately.

`node --test brain/test/team-run.test.cjs` tests the report validator.

## v2 • تقييم الفريق والتحقق من الأدلة

شغّل `node brain/bin/serve-dashboard.cjs` وافتح http://127.0.0.1:8765/ لمقارنة التجربة الأولى بتقييم المتخصصين الستة. السجلان تاريخيان. زر GitHub يفحص حالة الفرع عند الطلب. الفحص المحلي للملفات يحتاج إلى تاريخ Git متاح.

The v1 pilot is format-checked and historical only. For new assessments use runs/assessment-v2.json as the schema example. Obtain the expected commit independently from the checkout under review. Run from the repository root:

    node brain/team/verify-run.cjs brain/team/runs/assessment-v2.json 5f12b02bdbe201bc4830d4db95158debe91582f5
    node --test brain/test/*.test.cjs

The archived assessment intentionally returns BLOCKED (exit 1) even with matching files. GitHub run 51204462031 for that revision failed the owner-reference audit. The later source file added a December 9 Tarneeb UI decision. It does not establish the subsequent mobile acceptance. Do not overwrite the owner pin from this report.

Each evidence entry identifies a regular file and its Git blob at the caller-provided commit. SOURCE_MATCH_ONLY establishes file identity at that revision. An independent check of CI, actor identity, permissions, scope and findings remains necessary. No report grants execution or release permission. Legacy reports cannot supply v2 evidence.

For measured sessions supply telemetry as one row per specialist with role, startMs and endMs (UTC epoch milliseconds), totalTokens (integer or null). Use a common clock and measured counters only. Unknown timing uses null telemetry and null peak. Metrics compute the span from first start to last end, sum of specialist durations, intervals overlapping at peak, and total specialist tokens only when all counts exist. Brian's own usage is excluded. Reported data is not authenticated host telemetry. The dashboard exposes only the two fixed archives. No background collection or model execution is enabled.

## V3 local execution

For the separate on-demand SQLite queue, Ollama provider, interruption recovery and dashboard, see [Brian V3](../v3/README.md). The hosted instructions above still apply to hosted sessions. The local runner is proposal-only, not genuine independent subagents; it validates required tree sections and reviews exact digest, not substantive truth or real owner consent.
