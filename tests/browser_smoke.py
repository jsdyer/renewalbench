"""Exercise real private quote flows at a project subpath using runner Chrome."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import os
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright, expect
from browser_switch import switching

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    screenshots = ROOT / 'browser-checks'
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / 'dist', Path(temporary) / 'renewalbench')
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
                page = browser.new_page(viewport={'width': 1440, 'height': 1080})
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.goto(f'http://127.0.0.1:{server.server_port}/renewalbench/')
                expect(page.locator('#results')).to_be_visible()
                assert page.locator('#comparison-table tbody tr').count() == 2
                expect(page.locator('#rate-difference')).to_have_text('+$211.51 / month')
                page.get_by_label('Inspect renewal rate', exact=True).select_option(label='4%')
                expect(page.locator('#rate-difference')).to_have_text('$0.00 / month')
                expect(page.locator('#rate-after')).to_have_text('$2,416.99')
                expect(page.locator('#previous-rate')).to_be_disabled()
                page.locator('#next-rate').click()
                assert page.locator('#inspect-rate option:checked').inner_text() == '4.5%'
                page.locator('[data-years="15"]').click()
                expect(page.locator('[name=scenarioMonths]')).to_have_value('180')
                expect(page.locator('#rate-scenario-result')).to_be_visible()
                page.locator('[name=scenarioMonths]').fill('181')
                expect(page.locator('#years-left')).to_contain_text('15 years and 1 month')
                page.locator('[data-years="20"]').click()
                page.locator('[name=scenarioNewRate]').fill('6')
                expect(page.locator('#rate-scenario-result')).to_be_hidden()
                page.get_by_role('button',name='Calculate payment scenario',exact=True).click()
                expect(page.locator('#rate-scenario-result')).to_be_visible()
                expect(page.locator('#rate-difference')).to_contain_text('+')
                assert page.evaluate("localStorage.getItem('coolcode:renewalbench:workspace')") is None
                page.locator('[name=scenarioBalance]').fill('0.01')
                page.locator('[name=scenarioMonths]').fill('480')
                page.get_by_role('button', name='Calculate payment scenario', exact=True).click()
                expect(page.locator('#rate-plot')).to_be_visible()
                assert 'NaN' not in page.locator('#rate-plot').inner_html()
                page.locator('[name=scenarioBalance]').fill('400000')
                page.locator('[name=scenarioMonths]').fill('240')
                page.get_by_role('button', name='Calculate payment scenario', exact=True).click()
                nojs = browser.new_page(java_script_enabled=False)
                nojs.goto(f'http://127.0.0.1:{server.server_port}/renewalbench/')
                expect(nojs.locator('[name=scenarioBalance]')).to_be_disabled()
                expect(nojs.locator('#workspace button[type=submit]')).to_be_disabled()
                expect(nojs.locator('[data-renewal-intro]')).to_contain_text('$211.51')
                nojs.close()
                original = page.locator('[name=principal]').input_value()
                rate = page.locator('#quotes [name=annualRate]').first.input_value()
                page.locator('[name=scenarioBalance]').fill('355900')
                page.locator('[data-years="15"]').click()
                page.locator('[data-view=method]').click()
                page.locator('#copy-basis').click()
                expect(page.locator('[name=principal]')).to_have_value('355900')
                expect(page.locator('[name=amortizationMonths]')).to_have_value('180')
                expect(page.locator('#results')).to_be_hidden()
                expect(page.locator('#quotes [name=annualRate]').first).to_have_value(rate)
                page.locator('#undo-copy').click()
                expect(page.locator('[name=principal]')).to_have_value(original)
                expect(page.locator('[name=amortizationMonths]')).to_have_value('240')
                page.locator('[data-view=method]').click()
                page.locator('a[href="#workspace"]').first.click()
                expect(page.locator('#workspace')).to_be_visible()
                page.locator('[name=horizonMonths]').fill('48')
                expect(page.locator('#results')).to_be_hidden()
                page.locator('#calculate').click()
                expect(page.locator('#status')).to_contain_text('after its quoted term')
                page.locator('[name=horizonMonths]').fill('36')
                page.locator('#add-quote').click()
                offer = page.locator('.quote').nth(2)
                offer.locator('[name=name]').fill('<img src=x onerror=alert(1)>')
                offer.locator('[name=annualRate]').fill('4.12')
                page.locator('#add-lump').click()
                page.locator('#lumps [name=amount]').fill('1000')
                page.locator('#calculate').click()
                expect(page.locator('#results')).to_be_visible()
                assert page.locator('#comparison-table tbody tr').count() == 3
                assert page.locator('img').count() == 0
                page.locator('#save').click()
                expect(page.locator('#storage-status')).to_contain_text('Saved on this browser')
                page.locator('#example').click()
                assert page.locator('.quote').count() == 2
                page.locator('#load').click()
                assert page.locator('.quote').count() == 3
                page.locator('#calculate').click()
                with page.expect_download() as dl:
                    page.locator('#export').click()
                data_path = Path(temporary) / 'workspace.json'
                dl.value.save_as(data_path)
                exported = json.loads(data_path.read_text())
                assert len(exported['quotes']) == 3
                page.locator('#example').click()
                page.locator('#import').set_input_files(data_path)
                expect(page.locator('#storage-status')).to_contain_text('Workspace imported')
                assert page.locator('.quote').count() == 3
                bad = Path(temporary) / 'invalid.json'
                bad.write_text('{"schema":"bad"}')
                page.locator('#import').set_input_files(bad)
                expect(page.locator('#storage-status')).to_contain_text('Import rejected')
                assert page.locator('.quote').count() == 3
                page.locator('#calculate').click()
                with page.expect_download() as dl:
                    page.locator('#report').click()
                assert dl.value.suggested_filename.endswith('.txt')
                page.screenshot(path=str(screenshots / 'desktop.png'), full_page=True)
                page.locator('[data-view=schedule]').click()
                expect(page.locator('#schedule-content')).to_be_visible()
                assert page.locator('#schedule-body tr').count() == 37
                page.locator('#schedule-quote').select_option('2')
                with page.expect_download() as dl:
                    page.locator('#download-csv').click()
                csv_path = Path(temporary) / 'schedule.csv'
                dl.value.save_as(csv_path)
                assert 'Amount owing CAD' in csv_path.read_text()
                page.locator('#forget').click()
                assert page.evaluate("localStorage.getItem('coolcode:renewalbench:workspace')") is None
                page.set_viewport_size({'width': 390, 'height': 844})
                for view in ['schedule', 'method', 'compare']:
                    page.locator(f'[data-view={view}]').click()
                    page.screenshot(path=str(screenshots / f'mobile-{view}.png'), full_page=True)
                    overflow = page.evaluate("[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>({tag:e.tagName,id:e.id,class:e.className,width:e.getBoundingClientRect().width,right:e.getBoundingClientRect().right})).slice(0,20)")
                    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), (view, overflow)
                page.screenshot(path=str(screenshots / 'mobile.png'), full_page=True)
                assert not errors, errors
                # Exercise the direct search landing page in a fresh browser context.
                case_page = browser.new_page(viewport={'width': 390, 'height': 844})
                case_page.route('https://**/*', lambda route: route.abort())
                case_page.goto(f'http://127.0.0.1:{server.server_port}/renewalbench/monthly-prepayments.html')
                case_page.wait_for_function("() => {const q=s=>document.querySelector(s);return q('#result-summary').textContent.trim().length > 0 && [...q('#quotes').querySelectorAll('input')].some(i=>i.value==='Extra $100 per month');}")
                assert case_page.locator('link[rel="canonical"]').get_attribute('href') == 'https://coolcode.ca/renewalbench/monthly-prepayments.html'
                assert case_page.locator('h1').inner_text() in case_page.title()
                assert case_page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                switching(browser,f'http://127.0.0.1:{server.server_port}/renewalbench/',screenshots,temporary)
                browser.close()
            print('Browser checks passed: quotes, validation, lumps, save/load, JSON/CSV/report, safe text, all mobile views')
        finally:
            server.shutdown()


if __name__ == '__main__':
    main()
