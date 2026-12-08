"""Real-browser save/resume contract for the current Web shell.

A genuine URL reload at #game opens the game directly. A test fixture that
injects an active save while visiting the un-hashed base URL opens Home.
Both entry routes are valid and must resume through a VISIBLE control.
This helper requires native browser localStorage and checks that the actual
match stays identical; the separate live turn clock may freeze/restart.
Do not use it for archived HTML or the about:blank storage shim.
"""


def resume_saved_game(page):
    page.locator('body[data-page]').wait_for(state='attached')
    route = page.locator('body').get_attribute('data-page')
    assert route in ('game', 'home', 'library', 'records', 'settings', 'roadmap'), (
        'Unexpected page on saved-game reload', route
    )
    saved = page.evaluate("localStorage.getItem('fattet-l3bet-v1')")
    assert saved, 'Native localStorage has no saved match'
    active = page.evaluate("""() => {
        const data=JSON.parse(localStorage.getItem('fattet-l3bet-v1') || 'null');
        return data?.active?.state?.phase !== 'over' && !!data?.active?.id;
    }""")
    assert active, 'Resume requires a genuinely active, unfinished saved game'

    if route == 'game':
        assert page.evaluate("location.hash") == '#game', (
            'Game view and browser route diverged after reload'
        )
        back = page.locator('.game-toolbar > [data-page="home"]')
        assert back.count() == 1 and back.is_visible(), (
            'Game toolbar provides no visible Home escape'
        )
        back.click()
    elif route != 'home':
        home = page.locator('.nav-item[data-page="home"]')
        assert home.count() == 1 and home.is_visible(), (
            'No visible Home route from the reloaded page'
        )
        home.click()

    page.locator('body[data-page="home"]').wait_for(state='visible')
    resume = page.locator('[data-action="resume"]')
    assert resume.count() == 1 and resume.is_visible(), (
        'Saved match has no visible Resume action on Home'
    )
    resume.click()
    page.locator('body[data-page="game"]').wait_for(state='visible')
    assert page.evaluate("location.hash") == '#game', (
        'Home Resume did not enter the active game'
    )
    restored = page.evaluate("localStorage.getItem('fattet-l3bet-v1')")
    assert restored, 'Resume erased the saved match'
    before = __import__('json').loads(saved)
    after = __import__('json').loads(restored)
    before_active = before.get('active') or {}
    after_active = after.get('active') or {}
    before_clock = before_active.pop('turnClock', None)
    after_clock = after_active.pop('turnClock', None)
    assert before == after, (
        'Navigating Home and resuming changed the match state, scores, hands, or rules'
    )
    # An approved 20s name timer legitimately changes its startedAt/remainingMs
    # while Home freezes it and Resume restarts it. Comparing raw JSON is wrong:
    # preserve the complete game byte-for-byte except this ephemeral time state.
    if before_clock is not None or after_clock is not None:
        assert before_clock and after_clock, 'Resume dropped the active turn clock'
        assert before_clock['signature'] == after_clock['signature'], (
            'Resume started a different seat/turn timer'
        )
        now = page.evaluate('Date.now()')
        def remaining(clock):
            since = clock.get('startedAt')
            elapsed = max(0, now - since) if isinstance(since, (int, float)) else 0
            return max(0, clock['remainingMs'] - elapsed)
        assert remaining(after_clock) <= remaining(before_clock) + 1000, (
            'Resume reset the active seat timer rather than preserving elapsed time'
        )
