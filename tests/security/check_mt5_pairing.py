"""Requires a fresh temporary auth-session test user; never submits a trade or fake account snapshot."""
import asyncio
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True);context=await signed_in_context(browser);page=await context.new_page();auth={};errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def capture(r):
   if '/auth/v1/user' in r.url:
    u=urlsplit(r.url);auth['base']=f'{u.scheme}://{u.netloc}';auth['headers']={k:v for k,v in r.headers.items() if k in ('authorization','apikey')}
  page.on('request',capture)
  await page.goto('http://localhost:8080/connection',wait_until='domcontentloaded')
  await page.get_by_role('heading',name='Your MT5 accounts',exact=True).wait_for()
  if await page.get_by_role('button',name='Reconnect',exact=True).count():
   page.once('dialog',lambda d:d.accept('87654321'));await page.get_by_role('button',name='Reconnect',exact=True).first.click()
  else:
   await page.get_by_label('MT5 Login ID',exact=True).fill('87654321');await page.get_by_label('Broker name').fill('Test Broker');await page.get_by_label('Exact MT5 Server').fill('SLYK-Test-Demo');await page.get_by_role('button',name='Connect MT5',exact=True).click()
  await page.get_by_label('Terminal pairing key',exact=True).wait_for()
  key=await page.get_by_label('Terminal pairing key',exact=True).input_value();assert len(key)==64
  await page.get_by_role('button',name='Hide pairing key',exact=True).click()
  await page.get_by_role('cell').filter(has_text='••••4321').first.wait_for();await page.screenshot(path='/tmp/browser/slyk-ea/connection.png')
  print('PASS own account saved and paired, key hidden, broker password not collected')
  async def get(path):
   return await context.request.get(auth['base']+'/rest/v1/'+path,headers=auth['headers'])
  r=await get('mt5_terminals?select=account_id,revoked,execution_verified');assert r.ok;t=(await r.json())[0];assert t['execution_verified'] is False
  r=await get('mt5_terminals?select=key_hash');assert not r.ok;print('PASS terminal credential hashes cannot be read by app users')
  payload={'login':'11112222','server':'SLYK-Test-Demo','mode':'demo','sequence':1,'connected':False,'trade_allowed':False,'operating_state':'stopped','account':{'balance':0,'equity':0,'floating_pl':0,'closed_pl_today':0,'free_margin':0,'used_margin':0,'currency':'USD'},'positions':[],'deals':[],'results':[]}
  r=await context.request.post('http://localhost:8080/api/public/mt5/exchange',headers={'Authorization':'Bearer '+key},data=payload);assert r.status==403;assert await r.text()=='Terminal account mismatch';print('PASS mismatched MT5 login rejected before synchronization')
  r=await get('account_snapshots?select=id');assert await r.json()==[];print('PASS no fabricated snapshots saved')
  r=await context.request.post('http://localhost:8080/api/public/mt5/permit',headers={'Authorization':'Bearer '+key},data={'command_id':'66b0908e-a65d-4d32-8576-ec892d8b6d1f'});assert r.status==403;print('PASS unverified execution permit denied')
  await page.get_by_role('button',name='Disconnect',exact=True).click();await page.get_by_text('Disconnected. Existing MT5 positions were not closed.',exact=True).wait_for();r=await get('mt5_terminals?select=revoked');assert (await r.json())[0]['revoked']
  r=await context.request.post('http://localhost:8080/api/public/mt5/exchange',headers={'Authorization':'Bearer '+key},data=payload);assert r.status==403;print('PASS disconnect revokes old terminal credential')
  r=await context.request.post('http://localhost:8080/api/public/mt5/exchange',data=payload);assert r.status==401;print('PASS anonymous synchronization denied')
  await page.goto('http://localhost:8080/settings',wait_until='domcontentloaded');assert await page.get_by_role('button',name='Start bot',exact=True).is_disabled();assert await page.get_by_role('button',name='Stop bot',exact=True).count()==1;print('PASS Start/Stop preserved; Start stays blocked')
  for width,height in [(1280,1800),(390,844)]:
   await page.set_viewport_size({'width':width,'height':height})
   for route in ['/connection','/settings','/history','/mt5-setup','/']:
    await page.goto('http://localhost:8080'+route,wait_until='domcontentloaded');await page.wait_for_timeout(600)
    assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth'),route
   await page.screenshot(path=f'/tmp/browser/slyk-ea/dashboard-{width}.png');print('PASS layouts',width)
  r=await context.request.get('http://localhost:8080/api/public/mt5/ea');assert r.ok;assert '#include <Trade/Trade.mqh>' in await r.text();print('PASS EA source download')
  assert not errors,errors;await browser.close()
asyncio.run(main())
