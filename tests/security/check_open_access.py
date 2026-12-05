"""Run with a fresh temporary auth-session test user; never invokes live trading."""
import asyncio
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True);context=await signed_in_context(browser);page=await context.new_page();auth={}
  def capture(r):
   if '/auth/v1/user' in r.url:
    u=urlsplit(r.url);auth['base']=f'{u.scheme}://{u.netloc}';auth['headers']={k:v for k,v in r.headers.items() if k in ('authorization','apikey')}
  page.on('request',capture)
  await page.goto('http://localhost:8080/settings',wait_until='domcontentloaded');await page.get_by_role('button',name='Start bot',exact=True).wait_for()
  async def get(path):
   r=await context.request.get(auth['base']+'/rest/v1/'+path,headers=auth['headers']);assert r.ok;return await r.json()
  bots=await get('bot_instances?select=id,status')
  if not bots:
   await page.goto('http://localhost:8080/connection',wait_until='domcontentloaded');await page.get_by_label('MT5 Login ID',exact=True).fill('87654321');await page.get_by_label('Broker name').fill('Test Broker');await page.get_by_label('Exact MT5 Server').fill('SLYK-Test-Demo');await page.get_by_role('button',name='Connect MT5',exact=True).click();await page.get_by_label('Terminal pairing key',exact=True).wait_for();await page.get_by_role('button',name='Hide pairing key',exact=True).click();await page.goto('http://localhost:8080/settings',wait_until='domcontentloaded');bots=await get('bot_instances?select=id,status')
  assert bots;bot=bots[0]
  assert await get('user_approvals?select=user_id')==[], 'New user must not require approval record'
  print('PASS registered user has no approval record and accesses settings')
  async def rpc(status):
   return await context.request.post(auth['base']+'/rest/v1/rpc/set_bot_status',headers=auth['headers'],data={'_bot_id':bot['id'],'_status':status})
  r=await rpc('active');assert not r.ok;assert 'MT5 connection is not ready' in await r.text();print('PASS Start calls existing trading gate and blocks unverified MT5')
  r=await rpc('paused');assert r.ok
  await page.reload(wait_until='domcontentloaded');stop=page.get_by_role('button',name='Stop bot',exact=True);assert await stop.is_enabled();await stop.click();await page.get_by_text('Bot stopped.',exact=True).wait_for();assert (await get('bot_instances?select=id,status'))[0]['status']=='stopped';print('PASS Stop button persisted stopped state through existing control')
  assert await get('platform_settings?select=*')==[];assert await get('strategy_versions?select=*')==[];print('PASS owner-only settings and strategies remain protected')
  r=await context.request.post(auth['base']+'/rest/v1/rpc/request_access',headers=auth['headers'],data={});assert not r.ok;print('PASS retired approval action denied')
  await page.set_viewport_size({'width':390,'height':844});await page.wait_for_timeout(800);await page.screenshot(path='/tmp/browser/slyk/mobile-verified.png')
  await browser.close()
asyncio.run(main())
