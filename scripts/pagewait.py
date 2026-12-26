"""Playwright, except that waiting works on our pages. Their content policy refuses to run text as code, which is how wait_for_function normally polls."""
import time
from playwright.sync_api import Locator, Page, TimeoutError, sync_playwright
_limit = Page.set_default_timeout
def set_default_timeout(self, ms): self._wait_ms = ms; _limit(self, ms)
def wait_for_function(self, expression, *, arg=None, timeout=None, polling=None):
    ms = timeout if timeout is not None else getattr(self, "_wait_ms", 30000); end = time.time() + ms / 1000
    while True:
        try: got = self.evaluate(expression, arg)
        except Exception as e:
            if "navigation" not in str(e) and "destroyed" not in str(e): raise
            got = None  # the page is changing, so ask the next one
        if got: return got
        if time.time() > end: raise TimeoutError(f"waited {ms} ms for: {expression[:200]}")
        self.wait_for_timeout(50)
Page.set_default_timeout, Page.wait_for_function = set_default_timeout, wait_for_function
_scroll = Locator.scroll_into_view_if_needed
def scroll_into_view_if_needed(self, *, timeout=None):
    for left in (3, 2, 1, 0):  # the panel redraws itself, so the thing we found can be swapped for a new copy before we scroll to it
        try: return _scroll(self, timeout=timeout)
        except Exception as e:
            if "not attached" not in str(e) or not left: raise
            self.page.wait_for_timeout(100)
Locator.scroll_into_view_if_needed = scroll_into_view_if_needed
LAND = False  # test_garden.py covers these two. Everywhere else, the first suggestion stays on the map, and so does the sample yard.
def through(act):  # test_start.py covers the start screens. Everywhere else, a test that picks a goal or goes Home gets there from whichever screen is up.
    def do(self, selector, **k):
        if selector.startswith("[data-goal=") and self.is_visible("#helloMine"): act(self, "#helloMine")
        if selector == "#toHome" and self.is_visible("#helloHome"): selector = "#helloHome"
        got = act(self, selector, **k)
        if selector in ("#helloDemo", "#demo") and not LAND and not self.is_visible("#yardName"):
            try: self.wait_for_function("document.querySelector('#view') && !document.querySelector('#view').hidden && !document.querySelector('#toView').disabled", timeout=20000); act(self, "#toPlan")
            except TimeoutError: pass
        return got
    return do
Page.click, Page.tap = through(Page.click), through(Page.tap)
from playwright.sync_api import Browser
def seen_garden(make):
    def do(self, **k):
        c = make(self, **k)
        if not LAND: c.add_init_script("try { localStorage.setItem('yardGarden', '1'); } catch (e) {}")
        return c
    return do
Browser.new_context, Browser.new_page = seen_garden(Browser.new_context), seen_garden(Browser.new_page)
# Some controls sit in a folded section or in the More to draw menu. A person opens it first, so a test does too.
OPEN = """e => { let did = false; for (let d = e.parentElement; d; d = d.parentElement) if (d.tagName === 'DETAILS' && !d.open && !(e.tagName === 'SUMMARY' && e.parentElement === d)) { d.open = true; did = true; }
  const m = document.getElementById('moreTools'); if (m && m.hidden && m.contains(e)) { document.getElementById('moreDraw').click(); did = true; } return did; }"""
def reach(spot):
    try:
        if spot.count() and spot.first.evaluate(OPEN, timeout=2000): spot.page.wait_for_timeout(30)
    except Exception: pass
def opened(act, find):
    def do(self, *a, **k): reach(find(self, a)); return act(self, *a, **k)
    return do
for n in ("click", "tap", "fill", "check", "uncheck", "select_option", "focus", "hover", "inner_text"):
    setattr(Page, n, opened(getattr(Page, n), lambda g, a: g.locator(a[0])))
    setattr(Locator, n, opened(getattr(Locator, n), lambda l, a: l))
