from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
import os
import subprocess
import sys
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
    issues = page.get_attribute("#issueLink", "href")
    assert "line=Internet" in issues and "pinYear=2024" in issues
    assert "bill=" not in issues and "speed=" not in issues
    assert page.get_attribute("#issueLink", "target") == "_blank"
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
    assert "line=Wireless" in page.get_attribute("#issueLink", "href")
    page.click("#early")
    assert not page.is_visible("#issueLink")
    assert "$32.88" in page.inner_text("#headline")
    page.select_option("#year", "2023")
    page.select_option("#region", "Iqaluit")
    assert "$60.00" in page.inner_text("#headline")


def main():
    with ThreadingHTTPServer(
        ("127.0.0.1", 0), partial(Quiet, directory=root / "dist")
    ) as server, sync_playwright() as p:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(executable_path=os.environ.get("CHROME_BIN"))
        for width in [1280, 360]:
            page = browser.new_page(viewport={"width": width, "height": 900})
            errors = []
            foreign = []
            requests = []
            page.on("pageerror", lambda e: errors.append(str(e)))

            def route(req):
                requests.append(req.request.url)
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
            page.click('a[href="./offers/"]')
            page.wait_for_selector('#app:not([hidden])')
            assert page.locator('#bars button').count()==24
            page.click('#total')
            page.locator('#bars button').nth(11).click()
            assert 'Month 12' in page.inner_text('#inspect')
            page.click('#cardA summary')
            page.fill('#Aprice','121.47')
            assert '121.47' in page.inner_text('#termsA')
            assert '121.47' not in page.url
            assert '121.47' not in page.get_attribute('#issueLink','href')
            assert 'No CCTS match for JUCE' in page.inner_text('#unmatched')
            page.fill('#Amonths','125')
            assert page.is_disabled('#export') and page.is_disabled('#open-plan')
            page.fill('#Amonths','6')
            with page.expect_download() as dl:
                page.click('#export')
            import json
            assert json.loads(dl.value.path().read_text())['offers'][0]['monthly']==121.47
            # Private one-click handoff uses only a local JS module and its stylesheet.
            assert not any('/plancost/' in path for path in requests)
            public = page.url
            before = len(requests)
            page.click('#open-plan')
            inline = page.locator('#calculator')
            assert inline.locator('#monthly0').input_value()=='121.47'
            assert inline.locator('#promoMonths0').input_value()=='6'
            assert 'From After the promo' in inline.locator('#kind').text_content()
            inline.locator('#offers summary').first.click()
            inline.locator('#tax0').fill('12.345')
            inline.locator('#add').click()
            assert inline.locator('#ranked li').count()==3
            inline.locator('a[href="#prices"]').click()
            assert page.url==public
            assert not page.evaluate('localStorage.length || sessionStorage.length')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            assert page.locator('iframe').count()==0
            assert all(path.endswith(('.css','.mjs')) for path in requests[before:]),requests[before:]
            assert all('121.47' not in path and '12.345' not in path for path in requests)
            page.screenshot(path=root / f"browser-checks/inline-{width}.png")
            page.click('#back-to-offers')
            page.fill('#Aprice','122.48')
            page.click('#open-plan')
            assert page.is_visible('#plan-stale')
            assert inline.locator('#monthly0').input_value()=='121.47'
            assert inline.locator('#tax0').input_value()=='12.345'
            page.click('#replace-plan')
            page.wait_for_selector('#plan-stale',state='hidden',timeout=4000)
            assert inline.locator('#monthly0').input_value()=='122.48'
            assert inline.locator('#tax0').input_value()=='0'
            assert not page.is_visible('#plan-stale')
            inline.locator('#save').click()
            page.click('#back-to-offers')
            page.select_option('#provider','eastlink')
            assert page.locator('.record').count()>=2
            page.locator('.record button').first.click()
            assert page.locator('#pickA').input_value().startswith('eastlink-')
            # Exercise the first capture with explicit payment timing even if prices later change.
            data=json.loads((root/'web/offers/prices.json').read_text())
            stamp=data['eastlink']['editions'][1]['observed']
            page.select_option('#cardA select[aria-label="Offer A observation"]','eastlink-940@'+stamp)
            assert 'ip=Eastlink' in page.get_attribute('#issueLink','href')
            page.select_option('#Atiming','late')
            assert '$2,525.00' in page.inner_text('#sumA')
            page.check('#Aoptional')
            page.select_option('#Atiming','none')
            assert '$2,790.00' in page.inner_text('#sumA')
            with page.expect_download() as dl:
                page.click('#export')
            offer=json.loads(dl.value.path().read_text())['offers'][0]
            assert (offer['monthly'],offer['promo'],offer['setup'])==(125,95,150)
            page.reload()
            page.wait_for_selector('#app:not([hidden])')
            assert page.locator('#pickA').input_value().startswith('eastlink-')
            assert page.input_value('#Atiming')=='included'
            assert not page.is_checked('#Aoptional')
            for w in [320,width]:
                page.set_viewport_size({"width":w,"height":970})
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),w
            page.screenshot(path=root / f"browser-checks/offers-{width}.png")
            page.click('a[href="../plancost/"]')
            page.wait_for_selector('#load')
            page.click('#load')
            assert page.input_value('#monthly0')=='122.48'
            page.click('#forget')
            assert not page.evaluate('localStorage.length')
            assert not errors and not foreign, (errors, foreign)
            page.close()
        browser.close()
        server.shutdown()
    subprocess.run([sys.executable, str(root / 'merged/plancost/tests/browser_smoke.py')], check=True)


if __name__ == "__main__":
    main()
