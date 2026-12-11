"""M1 Web: real offline backup download/import, corrupt JSON rejection, two browsers.
The gate validates local session durability, not Jawaker rules parity.
"""
import http.server
import json
import os
import pathlib
import socketserver
import threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
HTML = ROOT / "dist" / "Fattet-L3bet.html"
KEY = "fattet-l3bet-v1"
BROWSER = os.environ.get("QA_BROWSER", "chromium")

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

def snapshot(page):
    return page.evaluate("(key) => JSON.parse(localStorage.getItem(key))", KEY)

def run():
    assert HTML.is_file(), "Build standalone HTML first"
    class Server(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
    server = Server(("127.0.0.1", 0), lambda *args, **kw: Quiet(*args, directory=str(HTML.parent), **kw))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_address[1]}/{HTML.name}"
    report = []
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel="msedge", headless=True) if BROWSER == "edge" else pw.chromium.launch(headless=True)
            try:
                for width, height in ((1366, 900), (390, 844)):
                    context = browser.new_context(viewport={"width": width, "height": height}, locale="ar", accept_downloads=True)
                    page = context.new_page()
                    errors = []
                    page.on("pageerror", lambda e: errors.append(str(e)))
                    try:
                        page.goto(url, wait_until="domcontentloaded")
                        page.locator('[data-page="library"]').first.click()
                        page.locator('[data-launch="tarneeb"]').first.click()
                        assert snapshot(page)["active"]["id"] == "tarneeb"
                        page.locator('.game-toolbar > [data-page="home"]').click()
                        page.locator('[data-page="settings"]').first.click()
                        page.locator('input[name="name"]').fill("اختبار النسخة")
                        page.locator('#settings-form button[type="submit"]').click()
                        expected = snapshot(page)
                        assert expected["profile"]["name"] == "اختبار النسخة"
                        with page.expect_download() as dl:
                            page.locator('[data-action="backup-export"]').click()
                        download = dl.value
                        assert download.suggested_filename.startswith("Fattet-L3bet-backup-")
                        assert download.suggested_filename.endswith(".json")
                        path = pathlib.Path(download.path())
                        backup = json.loads(path.read_text(encoding="utf-8"))
                        assert backup == expected, "Backup must match all persisted local data"
                        backup_bytes = path.read_bytes()
                        page.evaluate("() => localStorage.clear()")
                        page.reload(wait_until="domcontentloaded")
                        assert snapshot(page) is None
                        page.locator('[data-page="settings"]').first.click()
                        page.locator("#backup-input").set_input_files({"name": "backup.json", "mimeType": "application/json", "buffer": backup_bytes})
                        page.locator('[data-action="backup-confirm-import"]').click()
                        restored = snapshot(page)
                        assert restored == expected, "Restored storage should match exported state exactly"
                        page.reload(wait_until="domcontentloaded")
                        assert page.locator('[data-action="resume"]').count() == 1
                        page.locator('[data-action="resume"]').click()
                        assert page.locator("body").get_attribute("data-active-game") == "tarneeb"
                        assert page.locator(".game-toolbar").count() == 1
                        page.locator('.game-toolbar > [data-page="home"]').click()
                        page.locator('[data-page="settings"]').first.click()
                        before = snapshot(page)
                        page.locator("#backup-input").set_input_files({"name":"bad.json","mimeType":"application/json","buffer":b"{invalid"})
                        assert snapshot(page) == before, "Broken JSON cannot erase current saved session"
                        assert page.locator('[data-action="backup-confirm-import"]').count() == 0
                        assert not errors, errors
                        report.append({"browser": BROWSER, "width": width, "saved_id": restored["active"]["id"], "pass": True})
                    finally:
                        context.close()
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
    assert len(report) == 2
    print(json.dumps(report, ensure_ascii=False))
    print(f"PASS M1 offline backup/restore in {BROWSER}")

if __name__ == "__main__":
    run()
