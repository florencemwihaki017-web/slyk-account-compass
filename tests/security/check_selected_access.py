"""Run after auth-session creates a test user and the labeled fixtures exist.
No credentials are printed or saved. Fixtures are inserted/removed via database tools.
"""
import asyncio
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context

OWN_OBSERVATION = 'e36b815a-cb58-4f78-9a5f-f33e7aac7811'
OTHER_OBSERVATION = 'e36b815a-cb58-4f78-9a5f-f33e7aac7812'

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await signed_in_context(browser)
        page = await context.new_page()
        auth = {}
        def capture(request):
            if '/auth/v1/user' in request.url:
                parsed = urlsplit(request.url)
                auth['base'] = f'{parsed.scheme}://{parsed.netloc}'
                auth['headers'] = {k:v for k,v in request.headers.items() if k in ('authorization','apikey')}
        page.on('request', capture)
        await page.goto('http://localhost:8080/settings', wait_until='networkidle')
        await page.get_by_role('heading', name='Bot settings', exact=True).wait_for()
        assert auth.get('base') and auth.get('headers'), 'Missing authenticated test session'
        async def get(path):
            response = await context.request.get(auth['base'] + '/rest/v1/' + path, headers=auth['headers'])
            assert response.ok, 'Authenticated read failed'
            return await response.json()
        # One concrete check for each selected access rule.
        assert await get('platform_settings?select=*') == [], 'User can read owner settings'
        print('PASS: full platform settings are not readable by a user')
        assert await get('strategy_versions?select=*') == [], 'User can read protected strategy configuration'
        print('PASS: strategy configuration is owner-only')
        observations = await get('market_observations?select=id&source=eq.security-test-selected-rls')
        assert {o['id'] for o in observations} == {OWN_OBSERVATION}, 'Market observations leak across users or own access is broken'
        print('PASS: own observation readable; another user observation hidden')
        summary = await get('rpc/get_account_safety_settings')
        assert len(summary) == 1
        assert set(summary[0]) == {'live_trading_enabled','emergency_stop','max_positions_per_symbol','max_lot'}
        assert summary[0]['live_trading_enabled'] is False
        print('PASS: only four non-secret safety fields are returned')
        anonymous = await context.request.get(auth['base']+'/rest/v1/rpc/get_account_safety_settings',headers={'apikey':auth['headers']['apikey']})
        assert not anonymous.ok, 'Anonymous safety projection was accessible'
        print('PASS: anonymous projection denied')
        await page.reload(wait_until='networkidle')
        await page.get_by_role('heading', name='Bot settings', exact=True).wait_for()
        await page.screenshot(path='/tmp/browser/slyk/security-settings.png')
        print('PASS: real signed-in settings page loads after restrictions')
        await browser.close()

if __name__ == '__main__':
    asyncio.run(main())
