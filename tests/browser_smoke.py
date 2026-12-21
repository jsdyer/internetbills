from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def exercise(page):

    assert "$83.65" in page.inner_text("#headline")
    if page.is_visible("#jump-bill"):
        page.click("#jump-bill")
        assert page.evaluate("document.activeElement.id") == "bill"
    page.fill("#bill", "100")
    page.fill("#speed", "500")
    assert "$16.35" in page.inner_text("#receipt") and "$0.20" in page.inner_text(
        "#receipt"
    )
    page.click("#pin")
    page.select_option("#year", "2024")
    assert "$4.91 less" in page.inner_text("#reference")
    page.click("#swap")
    assert "$4.91 more" in page.inner_text("#reference")
    assert "$16.35" in page.inner_text("#receipt")
    page.click("#share")
    assert "pinArea=Canada" in page.url and "pinYear=2024" in page.url
    assert "bill=" not in page.url and "speed=" not in page.url
    page.reload()
    page.wait_for_selector("#swap")
    assert "$4.91 more" in page.inner_text("#reference")
    page.select_option("#level", "7")
    assert not page.is_visible("#swap")
    page.select_option("#year", "2021")
    assert "No published price" in page.inner_text("#headline")
    page.click("#available")
    assert page.input_value("#year") == "2024"
    page.select_option("#service", "mobile")
    page.select_option("#level", "6")
    assert "No published price" in page.inner_text("#headline")
    assert page.get_attribute("#reference a", "href") == "#offers"
    page.click("#early")
    assert "$32.88" in page.inner_text("#headline")
    page.select_option("#year", "2023")
    page.select_option("#region", "Iqaluit")
    assert "$60.00" in page.inner_text("#headline")


def main():
    with ThreadingHTTPServer(
        ("127.0.0.1", 0), partial(Quiet, directory=root / "dist")
    ) as server, sync_playwright() as p:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch()
        for width in [1280, 360]:
            page = browser.new_page(viewport={"width": width, "height": 900})
            errors = []
            foreign = []
            page.on("pageerror", lambda e: errors.append(str(e)))

            def route(req):
                if req.request.url.startswith("http://127.0.0.1:"):
                    req.continue_()
                else:
                    foreign.append(req.request.url)
                    req.abort()

            page.route("**/*", route)
            page.goto(f"http://127.0.0.1:{server.server_port}/")
            page.wait_for_selector("#work", timeout=10000)
            assert page.locator("#sources a").count() > 0
            page.screenshot(path=root / f"browser-checks/{width}.png", full_page=True)
            exercise(page)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert not errors and not foreign, (errors, foreign)
            page.close()
        browser.close()
        server.shutdown()


if __name__ == "__main__":
    main()
