# Pre-code program-tree checklist / شجرة البرنامج قبل البرمجة

This is a full-product planning template, not a release, permission grant, implementation or proof of approval. Start with one clearly scoped task, owner-approved baseline and pinned source SHA. Write a specific complete tree in a separate proposal artifact; include all relevant modules/screens/functions, not only the requested visible screen. Use explicit “not applicable + reason” rather than blank sections, and mark every unknown. A material unknown blocks readiness. For a protected existing product, list what is untouched.

## Stage 1: Researcher
Compare at least two relevant products: name, source URL, checked date, version/platform, specific UX/features, strengths, shortcomings, verified cost and technical constraints, opportunities for original improvement. Cite official platform/API docs when relevant; no copied assets, source or distinctive design. Distinguish direct observation vs published claims vs assumptions. If research access is unavailable, state the missing evidence and BLOCK rather than invent.

## Stage 2: Architect — product tree
Record program ID, draft revision, source SHA, task, scope and baseline. Fill every area:
1. **purposeAndScope** — user goal, target audience/platform, success criteria, boundaries.
2. **completeModuleTree** — nested hierarchy Program → module → screen/service → actions/state; cover launch, entry/login if relevant, main navigation, settings, core features, integrations, storage, tests, packaging and support. Every user goal maps to a leaf; show dependencies.
3. **userJourneysAndScreens** — step-by-step entry, normal flow, alternate/exit/recovery, screen structure, accessible navigation.
4. **featureBehaviors** — rules, inputs, outputs, transitions, edge cases, rejection, empty/error/offline states.
5. **dataModelAndLifecycle** — entities, persistence, update/delete, validation, ownership and retention; what is not collected.
6. **servicesAndInterfaces** — API contracts, dependency boundary, data flow, permissions, fallbacks and compatibility.
7. **platformAndPermissions** — supported environment/device/SDK, assumptions, user consent, constraints, cost.
8. **securityPrivacyAbuse** — threat and failure model, protected actions, no secrets or unauthorized access, explicit controls.
9. **usabilityAccessibility** — evidence-backed UX, original design/wireframes, layout sizing, keyboards/screen readers/RTL, loading/offline/retry.
10. **competitorsAndAlternatives** — Researcher/Designer findings, alternatives considered and decision rationale.
11. **qualityAcceptance** — measurable criteria per leaf, negative and regression tests, real-device/real-service gates when required; mock/unit evidence is not end-to-end.
12. **deploymentAndRollback** — separate candidate branch/version, build signing/runtime constraints, backward compatibility/rollback, explicit release blocker.
13. **risksUnknownsAndDecisions** — risks, missing information, blocked decisions, mitigations and limitations.
14. **exclusionsAndLocks** — explicit non-goals, protected assets/version and changes that require fresh owner approval.

## Stages 3–5: Review and reconcile
Developer proposes feasibility alternatives; Designer independently compares at least two comparable products and proposes original UX improvements; QA maps acceptance/test matrix to every important tree leaf; Auditor checks scope, policy, security, costs and evidence; Documentation records all findings, blockers and decisions. Brian consolidates the final full tree, including disagreements and changes from draft. No implementation in these phases.

## Stage 6: exact-version final review — no authorization
For a hosted session save the final proposal artifact, immutable for this review. Record unique program/proposal ID, revision, pinned source SHA, task/scope, full tree, review decisions and exact-byte SHA-256 digest (compute on the exact artifact before owner review). Keep reviews separate from the hashed proposal so append-only review metadata does not change the reviewed content. Each of the seven specialists records its role, exact final digest, OK/BLOCK, evidence and limitations. Recompute digest before readiness; missing/stale/blocked review or changed artifact is blocked. Any revision invalidates all previous reviews and prior approval; repeat reviews. Local V3 computes its own canonical SHA-256 candidate from the full structured tree, draft, source/task, round, initial reports and ID, and then requires seven matching local role reviews. The bounded local tree is a compact planning report; for a complex product use a detailed hosted artifact and don't treat outline validation as proof of comprehensive coverage.

## Stage 7: explicit owner decision
Present the full artifact, exact revision/digest and outstanding risks. Ask the owner in an authentic conversation to approve the specific version. A model or JSON record cannot authenticate the owner, and the local V3 runner has no approve/implement command. Fixture results and prior approvals grant no rights. Actual writes require that approval plus any separate scoped authorization and existing locks. No purchase/release/deploy/merge/privilege changes without separate authority. If any content or scope changes, request new approval after all reviews. For hosted work, record the authentic owner response reference securely without publishing personal data; do not fabricate it.
