"""Check real saved-game navigation after a browser reload.

A reload on #game restores the game view directly; the Resume button now
lives on Home/Library. Test the actual Home -> Resume interaction instead of
clicking a nonexistent in-game control.
"""

def resume_saved_game(page):
    page.locator('body[data-page="game"]').wait_for(state='visible')
    assert page.evaluate('location.hash') == '#game', 'Reload lost the game route'
    saved = page.evaluate("localStorage.getItem('fattet-l3bet-v1')")
    assert saved, 'Native localStorage has no saved match'
    home = page.locator('.game-toolbar > [data-page="home"]')
    if home.is_visible():
        home.click()
    else:
        page.locator('.nav-item[data-page="home"]').click()
    page.locator('body[data-page="home"]').wait_for(state='visible')
    resume = page.locator('[data-action="resume"]')
    assert resume.count() == 1 and resume.is_visible(), 'Home Resume action missing'
    resume.click()
    page.locator('body[data-page="game"]').wait_for(state='visible')
    assert page.evaluate('location.hash') == '#game', 'Resume lost the game route'
    assert page.evaluate("localStorage.getItem('fattet-l3bet-v1')") == saved, (
        'Home/Resume unexpectedly changed saved game state'
    )
