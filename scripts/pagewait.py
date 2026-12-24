"""Playwright, except that waiting works on our pages. Their content policy refuses to run text as code, which is how wait_for_function normally polls."""
import time
from playwright.sync_api import Page, TimeoutError, sync_playwright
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
