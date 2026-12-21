"""Verify the switching calculator using the current deployment route or a test server."""
from pathlib import Path
import json
from playwright.sync_api import expect

ROOT=Path(__file__).resolve().parents[1]

def switching(browser,base,screenshots,temp,route=None):
    for width in [1280,390]:
        page=browser.new_page(viewport={'width':width,'height':900},accept_downloads=True)
        if route:
            page.route('**/*',route)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(base,timeout=60000)
        page.locator('.hero a[href="./switching-costs.html"]').click(timeout=45000)
        expect(page.locator('#verdict')).to_have_text('Renewing costs $1,220.17 less',timeout=45000)
        assert page.url==base+'switching-costs.html'
        assert page.locator('link[rel=canonical]').get_attribute('href')=='https://coolcode.ca/renewalbench/switching-costs.html'
        assert page.locator('meta[property="og:title"]').count()==1
        assert json.loads(page.locator('script[type="application/ld+json"]').first.text_content())['@graph'][0]['applicationCategory']=='FinanceApplication'
        assert page.locator('#series tr').count()==36
        page.screenshot(path=str(screenshots/f'switching-{width}.png'),full_page=True)
        requests=[]
        page.on('request',lambda req:requests.append(req.url) if req.url.startswith('http') else None)
        page.locator('#jumps button[data-month="24"]').click()
        expect(page.locator('#verdict')).to_have_text('Switching costs $1,045.12 less')
        expect(page.locator('#cash-note')).to_contain_text('Keep $1,500.00')
        page.locator('#exit').press('ArrowLeft')
        expect(page.locator('#verdict')).to_have_text('Renewing costs $518.06 less')
        page.locator('#later').click()
        expect(page.locator('#month')).to_have_text('24 mo')
        page.locator('#chart').click(position={'x':4,'y':20})
        expect(page.locator('#month')).to_have_text('1 mo')
        page.locator('#jumps button[data-month="12"]').click()
        page.locator('#penalty1').select_option('quote')
        expect(page.locator('#verdict')).to_have_text('More details needed')
        page.locator('#quoteDate1').fill('2028-01-01')
        page.locator('#charge1').fill('3,000')
        expect(page.locator('#verdict')).to_have_text('Renewing costs $2,220.17 less')
        page.locator('#earlier').click()
        expect(page.locator('#verdict')).to_have_text('More details needed')
        page.locator('#later').click()
        page.locator('#rule1').select_option('fixed')
        page.locator('#portion1').fill('350')
        expect(page.locator('#verdict')).to_have_text('Renewing costs $1,070.17 less')
        page.locator('#rule1').select_option('linear')
        expect(page.locator('#verdict')).to_have_text('Renewing costs $1,470.17 less')
        page.locator('#eligibility1').select_option('no')
        assert not page.locator('#cash1').is_visible()
        expect(page.locator('#verdict')).to_have_text('Renewing costs $2,220.17 less')
        page.locator('#costs-open summary').click()
        page.locator('#legal1').fill('')
        expect(page.locator('#missing')).to_contain_text('Legal or notary fees')
        page.locator('#principal').fill('bad')
        assert not page.locator('#valid').is_visible()
        assert page.locator('#save').is_disabled()
        page.locator('#reset').click()
        page.locator('#principal').fill('$399,000.25')
        page.locator('#jumps button[data-month="24"]').click()
        for action in ['save','csv','report']:
            with page.expect_download() as d:
                page.locator('#'+action).click()
            target=Path(temp)/d.value.suggested_filename
            d.value.save_as(target)
            if action=='save':
                saved=target
                assert json.loads(target.read_text())['principal']=='$399,000.25'
            if action=='csv':assert len(target.read_text().splitlines())==37
            if action=='report':assert 'Comparison prepared from your inputs' in target.read_text()
        page.locator('#clear').click()
        assert page.locator('#principal').input_value()==''
        assert page.locator('#penalty1').input_value()=='unknown'
        page.locator('#load').set_input_files(saved)
        expect(page.locator('#month')).to_have_text('24 mo')
        expect(page.locator('#principal')).to_have_value('$399,000.25')
        page.locator('#load').set_input_files(ROOT/'web/data/example.json')
        expect(page.locator('#origin')).to_contain_text('Loaded offers')
        expect(page.locator('#other1')).to_have_value('2500.00')
        expect(page.locator('#verdict')).to_have_text('More details needed')
        page.locator('#reset').click()
        page.emulate_media(media='print')
        expect(page.locator('#printed')).to_be_visible()
        expect(page.locator('#printed')).to_contain_text('Renewing costs $1,220.17 less')
        page.emulate_media(media='screen')
        for w in [width,320]:
            page.set_viewport_size({'width':w,'height':844})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
        assert not errors,errors
        assert page.evaluate('localStorage.length+sessionStorage.length===0')
        assert not requests,requests
        page.close()
