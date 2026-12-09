# Fattet L3bet — Brian's 50-Game Approval Control
**Owner governance record | 2026-12-09 | v1.1**

> This file is a **governance index**, not proof that all 50 games were approved. Existing descriptions in [GAMES.md](./GAMES.md) are executable-baseline descriptions, not owner acceptance. New direct owner decisions override older README/GAMES text. No approval is self-issued by Brian.

## LATEST OWNER APPROVAL STATE — 2026-12-09

**ONLY ONE CURRENT APPROVAL: GAME-01 Tarneeb = LOCKED.** On 2026-12-09 the owner revoked all other prior game approvals and required a single active approval. Hence GAME-02 through GAME-50 are **NOT_CURRENTLY_APPROVED**, including games formerly approved in prior discussions. Historical rules and decisions are retained as specification history, not as current game-release approval. Never infer renewed approval. If any text below conflicts, this directive wins. Existing Tarneeb's precise approved commit SHA is still not recorded: never invent it.

**BRIAN FIRST READ:** (1) root AGENTS.md; (2) docs/BRIAN_GAME_MASTER_V1_1.md; (3) docs/BRIAN_GAME_REGISTRY_V1_1.json; (4) direct latest owner change order. Do not edit or merge main. The controlled master is in the branch `brian/50-game-approval-reference-2026-12-09`.

## Unbreakable rules for Brian
1. **OWNER_EXPLICIT_ONLY:** No change to any user-approved game's game logic, scoring, turn timer, UI layout, card art, labels, theme, sound, or behavior without the owner's direct instruction.
2. A request to modify one item authorizes **only that item**. Do not refactor adjacent approved functions or change shared-engine behavior affecting other locked games.
3. Inform the owner *before* modifying a locked game, state the precise scope and risk, then execute only the direct order. Existing approval remains valid everywhere else.
4. Changes must have a recorded `CHG-ID`, exact owner instruction, affected `GAME-ID`, allowed and forbidden scope, original snapshot SHA, tests, screenshots when relevant, changed files, resulting SHA, and the owner's acceptance status.
5. Default = **DENY** for changes to an approved game when no written scope exists; the correct behavior is to report the conflict, not to repair or alter it silently.
6. Do not commit directly to `main`; use a development branch and review a PR. Passing CI is not a game approval.
7. The frozen approval snapshot SHA/tag **must still be captured** for the only currently approved game. Treat historical approval events as audit records only but **do not invent a commit hash**.
8. Shared card-table UI standard, **only where appropriate for the game**: results top-left, last trick top-right for trick-taking games, 30-second countdown/illumination around active player's name starting immediately at 30 (not 20), player's cards and names never overlap, visible opponent card backs/counts, functioning Theme 1 and Theme 2, preserved desktop layout and responsive mobile layout.
9. Shared doubling standard only where legal: permitted card itself selected; blue glow/raised subtly, no tilt and no intrusive text. Do not add trick counters to non-trick games. Cards in hand use the single approved deck.
10. Do not trust `docs/VALIDATION.md`'s September 2026 tests as evidence of December fixes; re-test after each change.
11. For any unclear rule, use `BLOCKED_RULE_CONFLICT` and request an owner decision; outside games like Jawaker are references, not policy authority.
12. The actual 50-game status list follows. `LOCKED`: final and frozen. `NOT_CURRENTLY_APPROVED`: previously user-approved, not safe to edit, exact Git SHA needs recording. `NOT_CURRENTLY_APPROVED`: coded description, not finally approved by owner.

## Register (50 exact game identities)
| ID | Game | Approval | Key gameplay boundary |
|---|---|---|---|
| GAME-01 | طرنيب | LOCKED | طلب 7–13؛ 13 كبوت يوقف الطلب؛ فشل 13 = −16؛ كبوت فريق = +16 ولاعب منفرد = +26؛ تعادل الفرق فتّة إضافية؛ ترحيل الموزع؛ مؤقت فعلي وبصري 30 ثانية. |
| GAME-02 | طرنيب سوري ٤١ | NOT_CURRENTLY_APPROVED | طلبات فردية 2–13؛ إعادة التوزيع عند مجموع أقل من 11؛ آخر ورقة تحدد الطرنيب؛ شرط 41 وشريك موجب. |
| GAME-03 | ٤٠٠ | NOT_CURRENTLY_APPROVED | الكبة طرنيب؛ طلبات فردية ومتطلبات رصيد؛ إذا استمر التعادل بعد فتّة فاصلة أولى تلعب ثانية، ثم تنتهي بالتعادل إن استمر. |
| GAME-04 | تركس كمبلكس | NOT_CURRENTLY_APPROVED | أربع ممالك؛ كمبلكس/تركس؛ عقوبات الملك والبنات والديناري واللمات؛ تدبيل الورقة نفسها؛ نتائج الممالك. |
| GAME-05 | تركس كمبلكس شراكة | NOT_CURRENTLY_APPROVED | كمبلكس وتركس بممالك أربع؛ تجميع نقاط الشريكين؛ عدم خلط احتساب الفردي بالشراكة. |
| GAME-06 | تركس شراكة | NOT_CURRENTLY_APPROVED | أربع ممالك، خمسة طلبات بكل مملكة، وتُحسب النقاط للفريقين. |
| GAME-07 | تركس | NOT_CURRENTLY_APPROVED | أربع ممالك وخمسة طلبات: الملك، البنات، الديناري، اللمات، التركس؛ الفائز أعلى مجموع فردي. |
| GAME-08 | هاند | NOT_CURRENTLY_APPROVED | تكوين مجموعات وتسلسلات، افتتاح 51، سحب/تنزيل/رمي، الجولات والعقوبات. |
| GAME-09 | هاند شراكة | NOT_CURRENTLY_APPROVED | قواعد الهاند بنظام فريقين، مع حساب خاص للشريك الفائز. |
| GAME-10 | هاند سعودي | NOT_CURRENTLY_APPROVED | حد الافتتاح يتجاوز آخر افتتاح؛ تسلسلات ومجموعات مع الجوكر. |
| GAME-11 | هاند سعودي شراكة | NOT_CURRENTLY_APPROVED | هاند سعودي بالشراكة والافتتاح المتدرج. |
| GAME-12 | بناكل | NOT_CURRENTLY_APPROVED | 18 ورقة؛ الجوكر والاثنان بديل؛ مجموعات الثلاثات والآسات؛ حد 222. |
| GAME-13 | كمبلكس سي سي | NOT_CURRENTLY_APPROVED | كمبلكس فقط في أربع ممالك؛ بلا طور تركيب تركس. |
| GAME-14 | سي سي شراكة | NOT_CURRENTLY_APPROVED | كمبلكس أربع ممالك؛ تسجيل نقاط المتقابلين كفريق. |
| GAME-15 | كسرة | NOT_CURRENTLY_APPROVED | كمبلكس وطرنيب وآخر لطشتين وتركس بكل مملكة؛ آخر لطشتين −60/−70. |
| GAME-16 | كسرة شراكة | NOT_CURRENTLY_APPROVED | كسرة بالشراكة مع جمع نقاط الفريق. |
| GAME-17 | كوت بو أربعة | NOT_CURRENTLY_APPROVED | تسع أوراق وجوكران؛ مزايدة 5–9؛ تسجيل خاص للكوت والجوكر. |
| GAME-18 | كوت بو ستة | NOT_CURRENTLY_APPROVED | نسخة ستة لاعبين؛ يلزم تدقيق توزيع المقاعد والأوراق منفصلًا. |
| GAME-19 | بلوت | NOT_CURRENTLY_APPROVED | 32 ورقة، صن/حكم، مشاريع، شراء، حد 152. |
| GAME-20 | ليخة | NOT_CURRENTLY_APPROVED | تبادل ثلاث، عقوبات بنت البستوني و10 الديناري والكبة، شراكة. |
| GAME-21 | بنت السبيت | NOT_CURRENTLY_APPROVED | عقوبات و«مينس» وتدبيل وقواعد دون لمات؛ حد 151. |
| GAME-22 | بصرة | NOT_CURRENTLY_APPROVED | أخذ الأوراق بالباصرة ومجاميع الأرقام؛ مكافآت 7 الديناري والولد، حد 121. |
| GAME-23 | طرنيب مصري | NOT_CURRENTLY_APPROVED | مزايدة بالنوع وأحكام الآوت أوف كول ومضاعفات القسمة. |
| GAME-24 | استيميشن | NOT_CURRENTLY_APPROVED | 18 جولة، توقع اللمات، داش وريسك. |
| GAME-25 | جاكارو | NOT_CURRENTLY_APPROVED | شراكة؛ A/K/4/7/J وحماية البداية، الفوز بثماني قطع. |
| GAME-26 | جاكارو كمبلكس | NOT_CURRENTLY_APPROVED | جاكارو مع K=13 و5 تحرك لاعبًا غير محمي، والحماية باقية. |
| GAME-27 | داما | NOT_CURRENTLY_APPROVED | داما تركية 8×8 وأخذ أكبر إلزامي وترقية وتعادلات. |
| GAME-28 | تونج | NOT_CURRENTLY_APPROVED | احتياط 13 وكومة 35 وأساسات مشتركة؛ قواعد إنهاء وتكرار. |
| GAME-29 | كونكان | NOT_CURRENTLY_APPROVED | 40 ورقة دون 8–10؛ مجموعات 11 ورقة وورقة ظاهرة. |
| GAME-30 | دومينو | NOT_CURRENTLY_APPROVED | سبعة أحجار، سحب في الثنائي، فوز عند 100. |
| GAME-31 | دومينو شراكة | NOT_CURRENTLY_APPROVED | سبعة أحجار، تمرير في الشراكة، حساب الفريق. |
| GAME-32 | روندة | NOT_CURRENTLY_APPROVED | 40 ورقة، مطابقة وسلسلة ومكافآت خاصة؛ بلا إعلان أزواج أولية. |
| GAME-33 | سعودي ديل | NOT_CURRENTLY_APPROVED | 3 مجموعات أملاك؛ حتى 3 حركات، اعتراض «لا!» والدفع المكشوف. |
| GAME-34 | مونوبو ديل | NOT_CURRENTLY_APPROVED | بطاقات أملاك مشتركة المحرك مع السعودي؛ الهوية لم تُعتمد. |
| GAME-35 | أونو | NOT_CURRENTLY_APPROVED | تطابق لون/رقم، إعلان أونو، +4 مشروطة، منع تكديس بلس. |
| GAME-36 | شطرنج | NOT_CURRENTLY_APPROVED | حركات شطرنج كاملة وتبييت وترقية وتعادل. |
| GAME-37 | لودو | NOT_CURRENTLY_APPROVED | خروج بستة، ثلاث ستات متتالية تلغي الرمية، دخول دقيق. |
| GAME-38 | بنك الحظ | NOT_CURRENTLY_APPROVED | نسخة بطاقات أملاك، متجر ثم مقهى بدل بيت/فندق. |
| GAME-39 | محبوسة | NOT_CURRENTLY_APPROVED | حبس الحجر المنفرد دون ضرب؛ أحكام حبس الأم. |
| GAME-40 | طاولة ٣١ | NOT_CURRENTLY_APPROVED | مولتزيم، اتجاه واحد، لا ضرب، ضوابط أول حجر. |
| GAME-41 | الشايب | NOT_CURRENTLY_APPROVED | إزالة بنت البستوني؛ التخلص من الأزواج؛ حامل الورقة الوحيدة يخسر. |
| GAME-42 | شيش بيش | NOT_CURRENTLY_APPROVED | 15 حجرًا وضرب إلى البار وإدخال إلزامي. |
| GAME-43 | بنت السبعة | NOT_CURRENTLY_APPROVED | البدء بسبعة الديناري وتسلسل الأنواع، الأول المنهي يفوز. |
| GAME-44 | باتاك | NOT_CURRENTLY_APPROVED | نسخة إيهالي، عشر جولات، مزايدة 5 فأكثر، تسجيل 10×. |
| GAME-45 | تيتو | NOT_CURRENTLY_APPROVED | من البلوت مع شراء تيتو ومشاريع خاصة، حد 252. |
| GAME-46 | سوليتير | NOT_CURRENTLY_APPROVED | كلوندايك بسحب واحدة وأساسات A–K. |
| GAME-47 | أونو بلس | NOT_CURRENTLY_APPROVED | أونو مع تكديس عقوبة من نفس القيمة فقط. |
| GAME-48 | سوليتير العنكبوت | NOT_CURRENTLY_APPROVED | نوع واحد، 104 ورقة، ثماني سلاسل، خمس توزيعات. |
| GAME-49 | الحية والسلم | NOT_CURRENTLY_APPROVED | التحرك إلى 100 بقدوم دقيق، الستة لا تعيد الدور. |
| GAME-50 | كاسحة الألغام | NOT_CURRENTLY_APPROVED | أول مربع وجيرانه آمنون؛ الفوز بكشف كل المربعات الآمنة. |

## Change-order template (mandatory)
```yaml
change_id: CHG-YYYY-NNN
game_id: GAME-XX
owner_exact_direct_instruction: ""
owner_approval_date: ""
approved_scope_only: ""
explicitly_unchanged_scope: ""
baseline_commit_sha: null
files_touched: []
shared_engine_impact_assessment: ""
automated_tests: []
manual_visual_tests: []
before_after_evidence: []
resulting_commit_sha: null
owner_final_acceptance: PENDING
```

## Canonical rules to reconcile first
- **GAME-01 Tarneeb:** The owner's Dec 9 approval is final; bid 13 immediately stops bidding and bidder selects trump; 13-bid failure is −16; a whole team taking 13 is +16; one player taking all 13 is +26; draw triggers one additional round; dealer advances. This takes precedence over abbreviated or old `GAMES.md` wording. Current timer and layout requested later must be applied only to their authorized scope.
- **GAME-03 400:** Owner explicitly chose: if still tied after the first tiebreak round, play a second; if tied after second, finish match as a draw, even if baseline wording says simply 'draw'.
- **GAME-04–06:** Team/individual identities, kingdoms, complexes, latest-trick/score placement and doubling appearance are not interchangeable, even if they share a Trix engine.
- For all titles above, the baseline description is only a starting point; full rule text resides in `docs/GAMES.md`. Resolve conflicts in favor of newer explicit owner decisions. Do not implicitly approve entire inherited baseline.

## QA workflow
Before: identify affected game, approved status, last owner order, SHA and any shared engine. During: implement isolated diff. After: run game-specific rule tests, scoring and timing tests, theme/layout tests, cross-game regression checks, and attach evidence to PR. Approval is recorded **only** after user says approve and references a specific tested build.

## References
- [Existing 50 games and baseline descriptions](./GAMES.md)
- [Validation and limitations](./VALIDATION.md)
- [External references (non-binding)](./RULE-SOURCES.md)
- Master offline handoff: `Fattet_L3bet_50_Games_Brian_Master_v1.docx`; machine-readable registry: `Fattet_L3bet_50_Games_Brian_Registry_v1.json` (handoff files created outside this branch).

**No application code or game rules were modified by creating this policy file.**
