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
def through(act):  # test_start.py covers the start screens. Everywhere else, a test that picks a goal or goes Home gets there from whichever screen is up.
    def do(self, selector, **k):
        if selector.startswith("[data-goal=") and self.is_visible("#helloMine"): act(self, "#helloMine")
        if selector == "#toHome" and self.is_visible("#helloHome"): selector = "#helloHome"
        return act(self, selector, **k)
    return do
Page.click, Page.tap = through(Page.click), through(Page.tap)
