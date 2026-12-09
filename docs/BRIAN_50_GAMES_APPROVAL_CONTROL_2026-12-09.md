# Fattet L3bet — Brian's 50-Game Approval Control
**Owner governance record | 2026-12-09 | v1.0**

> This file is a **governance index**, not proof that all 50 games were approved. Existing descriptions in [GAMES.md](./GAMES.md) are executable-baseline descriptions, not owner acceptance. New direct owner decisions override older README/GAMES text. No approval is self-issued by Brian.

## Unbreakable rules for Brian
1. **OWNER_EXPLICIT_ONLY:** No change to any user-approved game's game logic, scoring, turn timer, UI layout, card art, labels, theme, sound, or behavior without the owner's direct instruction.
2. A request to modify one item authorizes **only that item**. Do not refactor adjacent approved functions or change shared-engine behavior affecting other locked games.
3. Inform the owner *before* modifying a locked game, state the precise scope and risk, then execute only the direct order. Existing approval remains valid everywhere else.
4. Changes must have a recorded `CHG-ID`, exact owner instruction, affected `GAME-ID`, allowed and forbidden scope, original snapshot SHA, tests, screenshots when relevant, changed files, resulting SHA, and the owner's acceptance status.
5. Default = **DENY** for changes to an approved game when no written scope exists; the correct behavior is to report the conflict, not to repair or alter it silently.
6. Do not commit directly to `main`; use a development branch and review a PR. Passing CI is not a game approval.
7. The frozen approval snapshot SHA/tag **must still be captured** for previously approved games. Treat the approval events as authoritative but **do not invent a commit hash**.
8. Shared card-table UI standard, **only where appropriate for the game**: results top-left, last trick top-right for trick-taking games, 30-second countdown/illumination around active player's name starting immediately at 30 (not 20), player's cards and names never overlap, visible opponent card backs/counts, functioning Theme 1 and Theme 2, preserved desktop layout and responsive mobile layout.
9. Shared doubling standard only where legal: permitted card itself selected; blue glow/raised subtly, no tilt and no intrusive text. Do not add trick counters to non-trick games. Cards in hand use the single approved deck.
10. Do not trust `docs/VALIDATION.md`'s September 2026 tests as evidence of December fixes; re-test after each change.
11. For any unclear rule, use `BLOCKED_RULE_CONFLICT` and request an owner decision; outside games like Jawaker are references, not policy authority.
12. The actual 50-game status list follows. `LOCKED`: final and frozen. `APPROVED_NEEDS_SNAPSHOT`: previously user-approved, not safe to edit, exact Git SHA needs recording. `UNAPPROVED_BASELINE`: coded description, not finally approved by owner.

## Register (50 exact game identities)
| ID | Game | Approval | Key gameplay boundary |
|---|---|---|---|
| GAME-01 | طرنيب | LOCKED | طلب 7–13؛ 13 كبوت يوقف الطلب؛ فشل 13 = −16؛ كبوت فريق = +16 ولاعب منفرد = +26؛ تعادل الفرق فتّة إضافية؛ ترحيل الموزع؛ مؤقت فعلي وبصري 30 ثانية. |
| GAME-02 | طرنيب سوري ٤١ | APPROVED_NEEDS_SNAPSHOT | طلبات فردية 2–13؛ إعادة التوزيع عند مجموع أقل من 11؛ آخر ورقة تحدد الطرنيب؛ شرط 41 وشريك موجب. |
| GAME-03 | ٤٠٠ | APPROVED_NEEDS_SNAPSHOT | الكبة طرنيب؛ طلبات فردية ومتطلبات رصيد؛ إذا استمر التعادل بعد فتّة فاصلة أولى تلعب ثانية، ثم تنتهي بالتعادل إن استمر. |
| GAME-04 | تركس كمبلكس | APPROVED_NEEDS_SNAPSHOT | أربع ممالك؛ كمبلكس/تركس؛ عقوبات الملك والبنات والديناري واللمات؛ تدبيل الورقة نفسها؛ نتائج الممالك. |
| GAME-05 | تركس كمبلكس شراكة | APPROVED_NEEDS_SNAPSHOT | كمبلكس وتركس بممالك أربع؛ تجميع نقاط الشريكين؛ عدم خلط احتساب الفردي بالشراكة. |
| GAME-06 | تركس شراكة | APPROVED_NEEDS_SNAPSHOT | أربع ممالك، خمسة طلبات بكل مملكة، وتُحسب النقاط للفريقين. |
| GAME-07 | تركس | UNAPPROVED_BASELINE | أربع ممالك وخمسة طلبات: الملك، البنات، الديناري، اللمات، التركس؛ الفائز أعلى مجموع فردي. |
| GAME-08 | هاند | UNAPPROVED_BASELINE | تكوين مجموعات وتسلسلات، افتتاح 51، سحب/تنزيل/رمي، الجولات والعقوبات. |
| GAME-09 | هاند شراكة | UNAPPROVED_BASELINE | قواعد الهاند بنظام فريقين، مع حساب خاص للشريك الفائز. |
| GAME-10 | هاند سعودي | UNAPPROVED_BASELINE | حد الافتتاح يتجاوز آخر افتتاح؛ تسلسلات ومجموعات مع الجوكر. |
| GAME-11 | هاند سعودي شراكة | UNAPPROVED_BASELINE | هاند سعودي بالشراكة والافتتاح المتدرج. |
| GAME-12 | بناكل | UNAPPROVED_BASELINE | 18 ورقة؛ الجوكر والاثنان بديل؛ مجموعات الثلاثات والآسات؛ حد 222. |
| GAME-13 | كمبلكس سي سي | UNAPPROVED_BASELINE | كمبلكس فقط في أربع ممالك؛ بلا طور تركيب تركس. |
| GAME-14 | سي سي شراكة | UNAPPROVED_BASELINE | كمبلكس أربع ممالك؛ تسجيل نقاط المتقابلين كفريق. |
| GAME-15 | كسرة | UNAPPROVED_BASELINE | كمبلكس وطرنيب وآخر لطشتين وتركس بكل مملكة؛ آخر لطشتين −60/−70. |
| GAME-16 | كسرة شراكة | UNAPPROVED_BASELINE | كسرة بالشراكة مع جمع نقاط الفريق. |
| GAME-17 | كوت بو أربعة | UNAPPROVED_BASELINE | تسع أوراق وجوكران؛ مزايدة 5–9؛ تسجيل خاص للكوت والجوكر. |
| GAME-18 | كوت بو ستة | UNAPPROVED_BASELINE | نسخة ستة لاعبين؛ يلزم تدقيق توزيع المقاعد والأوراق منفصلًا. |
| GAME-19 | بلوت | UNAPPROVED_BASELINE | 32 ورقة، صن/حكم، مشاريع، شراء، حد 152. |
| GAME-20 | ليخة | UNAPPROVED_BASELINE | تبادل ثلاث، عقوبات بنت البستوني و10 الديناري والكبة، شراكة. |
| GAME-21 | بنت السبيت | UNAPPROVED_BASELINE | عقوبات و«مينس» وتدبيل وقواعد دون لمات؛ حد 151. |
| GAME-22 | بصرة | UNAPPROVED_BASELINE | أخذ الأوراق بالباصرة ومجاميع الأرقام؛ مكافآت 7 الديناري والولد، حد 121. |
| GAME-23 | طرنيب مصري | UNAPPROVED_BASELINE | مزايدة بالنوع وأحكام الآوت أوف كول ومضاعفات القسمة. |
| GAME-24 | استيميشن | UNAPPROVED_BASELINE | 18 جولة، توقع اللمات، داش وريسك. |
| GAME-25 | جاكارو | UNAPPROVED_BASELINE | شراكة؛ A/K/4/7/J وحماية البداية، الفوز بثماني قطع. |
| GAME-26 | جاكارو كمبلكس | UNAPPROVED_BASELINE | جاكارو مع K=13 و5 تحرك لاعبًا غير محمي، والحماية باقية. |
| GAME-27 | داما | UNAPPROVED_BASELINE | داما تركية 8×8 وأخذ أكبر إلزامي وترقية وتعادلات. |
| GAME-28 | تونج | UNAPPROVED_BASELINE | احتياط 13 وكومة 35 وأساسات مشتركة؛ قواعد إنهاء وتكرار. |
| GAME-29 | كونكان | UNAPPROVED_BASELINE | 40 ورقة دون 8–10؛ مجموعات 11 ورقة وورقة ظاهرة. |
| GAME-30 | دومينو | UNAPPROVED_BASELINE | سبعة أحجار، سحب في الثنائي، فوز عند 100. |
| GAME-31 | دومينو شراكة | UNAPPROVED_BASELINE | سبعة أحجار، تمرير في الشراكة، حساب الفريق. |
| GAME-32 | روندة | UNAPPROVED_BASELINE | 40 ورقة، مطابقة وسلسلة ومكافآت خاصة؛ بلا إعلان أزواج أولية. |
| GAME-33 | سعودي ديل | UNAPPROVED_BASELINE | 3 مجموعات أملاك؛ حتى 3 حركات، اعتراض «لا!» والدفع المكشوف. |
| GAME-34 | مونوبو ديل | UNAPPROVED_BASELINE | بطاقات أملاك مشتركة المحرك مع السعودي؛ الهوية لم تُعتمد. |
| GAME-35 | أونو | UNAPPROVED_BASELINE | تطابق لون/رقم، إعلان أونو، +4 مشروطة، منع تكديس بلس. |
| GAME-36 | شطرنج | UNAPPROVED_BASELINE | حركات شطرنج كاملة وتبييت وترقية وتعادل. |
| GAME-37 | لودو | UNAPPROVED_BASELINE | خروج بستة، ثلاث ستات متتالية تلغي الرمية، دخول دقيق. |
| GAME-38 | بنك الحظ | UNAPPROVED_BASELINE | نسخة بطاقات أملاك، متجر ثم مقهى بدل بيت/فندق. |
| GAME-39 | محبوسة | UNAPPROVED_BASELINE | حبس الحجر المنفرد دون ضرب؛ أحكام حبس الأم. |
| GAME-40 | طاولة ٣١ | UNAPPROVED_BASELINE | مولتزيم، اتجاه واحد، لا ضرب، ضوابط أول حجر. |
| GAME-41 | الشايب | UNAPPROVED_BASELINE | إزالة بنت البستوني؛ التخلص من الأزواج؛ حامل الورقة الوحيدة يخسر. |
| GAME-42 | شيش بيش | UNAPPROVED_BASELINE | 15 حجرًا وضرب إلى البار وإدخال إلزامي. |
| GAME-43 | بنت السبعة | UNAPPROVED_BASELINE | البدء بسبعة الديناري وتسلسل الأنواع، الأول المنهي يفوز. |
| GAME-44 | باتاك | UNAPPROVED_BASELINE | نسخة إيهالي، عشر جولات، مزايدة 5 فأكثر، تسجيل 10×. |
| GAME-45 | تيتو | UNAPPROVED_BASELINE | من البلوت مع شراء تيتو ومشاريع خاصة، حد 252. |
| GAME-46 | سوليتير | UNAPPROVED_BASELINE | كلوندايك بسحب واحدة وأساسات A–K. |
| GAME-47 | أونو بلس | UNAPPROVED_BASELINE | أونو مع تكديس عقوبة من نفس القيمة فقط. |
| GAME-48 | سوليتير العنكبوت | UNAPPROVED_BASELINE | نوع واحد، 104 ورقة، ثماني سلاسل، خمس توزيعات. |
| GAME-49 | الحية والسلم | UNAPPROVED_BASELINE | التحرك إلى 100 بقدوم دقيق، الستة لا تعيد الدور. |
| GAME-50 | كاسحة الألغام | UNAPPROVED_BASELINE | أول مربع وجيرانه آمنون؛ الفوز بكشف كل المربعات الآمنة. |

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
