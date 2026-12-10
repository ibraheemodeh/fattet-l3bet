"""Real Chromium verification for Tarneeb's 30-second name-ring, including iframe."""
import http.server
import io
import pathlib
import re
import socketserver
import threading
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
DIST = ROOT / "dist"
HTML = DIST / "Fattet-L3bet.html"

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def changed_pixels(before, after):
    diff = ImageChops.difference(before.convert("RGB"), after.convert("RGB"))
    return sum(1 for p in diff.getdata() if max(p) > 22)

def main():
    source = HTML.read_text(encoding="utf-8")
    probe = r"""
window.__tarneebClockProbe = {
  start: (game='tarneeb') => createGame(game, {randomDealer:false}),
  sample: () => {
    const ring = document.querySelector('[data-turn-timer-seat="0"]');
    const arc = ring?.querySelector('.approved-turn-arc');
    const css = arc ? getComputedStyle(arc) : null;
    return {badge: document.querySelector('[data-turn-seconds-seat="0"]')?.textContent,
      ring: !!ring, visible: css?.visibility, opacity: css?.opacity,
      animation: css?.animationName, offset: css?.strokeDashoffset,
      inlineOffset: arc?.style.strokeDashoffset,
      stroke: css?.stroke, width: ring?.getBoundingClientRect().width,
      remaining: approvedClockRemaining(),
      duration: active?.turnClock?.durationMs,
      turn: active?.state?.turn, kind: active?.state?.kind};
  },
  jump: (elapsedMs) => {
    const t = active.turnClock;
    t.remainingMs = APPROVED_TURN_MS;
    t.startedAt = Date.now() - elapsedMs;
    scheduleApprovedClockLabel(active.state, t.signature);
  }
};
"""
    needle = "const $=s=>document.querySelector(s)"
    assert source.count(needle) == 1, "Cannot insert in-game probe"
    fixture = DIST / "_qa_game01_ring_20261210.html"
    wrapper = DIST / "_qa_game01_ring_frame_20261210.html"
    fixture.write_text(source.replace(needle, probe + "\n" + needle, 1), encoding="utf-8")
    wrapper.write_text('<!doctype html><html><body style="margin:0"><iframe sandbox="allow-scripts allow-same-origin" src="/' + fixture.name + '" style="width:100vw;height:100vh;border:0"></iframe></body></html>', encoding="utf-8")
    class Server(socketserver.ThreadingTCPServer):
        allow_reuse_address = True
    server = Server(("127.0.0.1", 0), lambda *a, **kw: Quiet(*a, directory=str(DIST), **kw))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_address[1]}"
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True)
            try:
                for framed in [False, True]:
                    for width, height in [(390, 844), (1366, 900)]:
                        ctx = browser.new_context(viewport={"width":width, "height":height}, locale="ar")
                        pg = ctx.new_page()
                        errors = []
                        pg.on("pageerror", lambda e: errors.append(str(e)))
                        pg.goto(base + "/" + (wrapper.name if framed else fixture.name), wait_until="domcontentloaded")
                        if framed:
                            pg.frame_locator("iframe").locator("#app").wait_for()
                        frame = pg.frame(url=lambda url: url.endswith("_qa_game01_ring_20261210.html")) if framed else pg
                        assert frame is not None, "Embedded game frame missing"
                        frame.locator("#app").wait_for()
                        frame.evaluate("() => window.__tarneebClockProbe.start()")
                        states = []
                        before = None
                        for elapsed in [0, 1000, 5000, 10000, 20000, 29000, 30000]:
                            frame.evaluate("(ms) => window.__tarneebClockProbe.jump(ms)", elapsed)
                            state = frame.evaluate("() => window.__tarneebClockProbe.sample()")
                            state["elapsed"] = elapsed
                            assert state["ring"] and state["kind"] == "tarneeb" and state["turn"] == 0, state
                            assert state["duration"] == 30000, state
                            assert state["animation"] == "none", ("CSS animation competing with JS", state)
                            assert state["width"] > 30, ("ring invisible", state)
                            assert state["visible"] == "visible", state
                            assert abs(float(state["offset"].replace("px","")) - elapsed/300) < 1.0, ("incorrect painted ring offset", state)
                            assert state["badge"] == str(30 - elapsed // 1000), ("number inconsistent with ring", state)
                            img = Image.open(io.BytesIO(frame.locator('[data-turn-timer-seat="0"]').screenshot()))
                            if before is None:
                                before = img
                            elif elapsed in [1000,5000,10000,20000]:
                                assert changed_pixels(before, img) > 2, ("no visible perimeter change", elapsed, state)
                            states.append({"elapsed":elapsed,"offset":state["offset"],"badge":state["badge"]})
                        # Reset the clock for the same game; real ticking must start at 30 and drain within the first second.
                        frame.evaluate("() => window.__tarneebClockProbe.start()")
                        pg.wait_for_timeout(1150)
                        live = frame.evaluate("() => window.__tarneebClockProbe.sample()")
                        assert live["badge"] in ["28","29"], ("real ticker did not advance",live)
                        assert 2.5 < float(live["offset"].replace("px","")) < 6.0, ("first-second visual indicator stalled",live)
                        # The same single-source 30s ring also drives another approved card game.
                        frame.evaluate("() => {window.__tarneebClockProbe.start('400');active.state.turn=0;render();}")
                        for elapsed in [0, 10000, 20000, 30000]:
                            frame.evaluate("(ms) => window.__tarneebClockProbe.jump(ms)", elapsed)
                            other = frame.evaluate("() => window.__tarneebClockProbe.sample()")
                            assert other["kind"] == "individual" and other["turn"] == 0 and other["duration"] == 30000, other
                            assert other["animation"] == "none", other
                            assert abs(float(other["offset"].replace("px","")) - elapsed/300) < 1.0, other
                            assert other["badge"] == str(30-elapsed//1000), other
                        assert not errors, ("browser exceptions",errors)
                        print("PASS actual 30s arc: framed=",framed,"width=",width,"steps=",states,flush=True)
                        ctx.close()
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
        fixture.unlink(missing_ok=True)
        wrapper.unlink(missing_ok=True)

if __name__ == "__main__":
    main()
