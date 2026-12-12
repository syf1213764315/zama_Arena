import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1366,height:820}})
p.setDefaultTimeout(5000)
p.on('pageerror',console.error)
await p.goto('http://127.0.0.1:5173')
await p.waitForSelector('#rows input')
await p.screenshot({path:'preview.png',fullPage:true})
assert.equal(await p.locator('select').count(),0)
await p.click('#go')
await p.click('#ok')
await p.setViewportSize({width:390,height:844})
assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
await p.locator('#rows input').first().press('End')
assert.equal(await p.locator('output').first().textContent(),'100')
await p.route('**/chain.js*',route=>route.fulfill({contentType:'application/javascript',body:`export async function connect(){let i=0;return {async step(){i++;return {side:0,user:'0x123456789abcdef',round:i===3?2:1,hp:i===3?[180,140]:[200,200],action:i===2?'Verify and settle':'Encrypt move'}}}}`}))
assert.equal(await p.locator('#address').count(),0)
await p.fill('#room','test')
for(let i=0;i<3;i++)await p.click('#go')
await p.waitForSelector('.clash')
assert.match(await p.innerText('#log'),/60 HP/)
await p.click('#reset')
assert.equal(await p.locator('#rows input').first().isEnabled(),true)
console.log('UI OK')
console.log(await p.evaluate(async()=>{const sdk=await import('/sdk/relayer-sdk-js.js');await sdk.initSDK();return sdk.SepoliaConfig.chainId}))
}finally{await b.close()}

