import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {apply} from '../index.js'
let route,cleanup
apply({effect:f=>{const c=f();if(c)cleanup=c},workspaceRegistry:{get:id=>id==='local'?{path:process.cwd()}:id==='ssh'&&process.env.TEST_MIRROR?{path:process.env.TEST_MIRROR}:null},connection:{fetch:{register:r=>{route=r}}}})
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
const page=await browser.newPage({viewport:{width:900,height:1032}})
page.on('pageerror',e=>console.log(e.message.slice(0,200)))
page.on('console',m=>console.log(m.text().slice(0,150)))
await page.route('http://test.local/**',async r=>{
  const url=new URL(r.request().url())
  if(url.pathname===route.path){const res=await route.fetch(new Request(url));return r.fulfill({status:res.status,json:await res.json()})}
  return r.fulfill({contentType:'text/html',body:'<div style="width:273px;background:#191919"><div id="app"></div><div data-sidebar-scrollport></div></div>'})
})
await page.goto('http://test.local/')
const boot=await build({stdin:{contents:`import React from 'react';import * as dom from 'react-dom';import {createRoot} from 'react-dom/client';window.__ModuleLoader__={load(m){m.factory(n=>n==='react'?React:dom).apply({slots:{inject:(n,f)=>f(),register:(o,C)=>{if(o.name==='shell.overlay'){
  const root=createRoot(document.querySelector('#app'));window.swap=id=>root.render(React.createElement(C,{wide:true,useSessions:f=>f({byId:{a:{id,retainedBy:{mainView:1}}}}),useWorkspaces:f=>f({phase:'ready',items:[{workspaceId:id,sessionIds:[id],title:id}]})}));window.swap('local')
}}}})}}`,resolveDir:process.cwd()},bundle:true,write:false})
await page.addScriptTag({content:boot.outputFiles[0].text})
await page.addScriptTag({path:'../client.js'})
await page.getByText(/Ryzen/).first().waitFor({timeout:6000})
await page.waitForFunction(()=>document.querySelectorAll('.js-line').length>=4,null,{timeout:5000})
await page.waitForFunction(()=>document.querySelector('.js-line')?.getAttribute('d')?.length>50,null,{timeout:12000})
await page.locator('.filmGraph').screenshot({path:'../../../graph-ui.png'})
await page.evaluate(()=>document.body.insertAdjacentHTML('beforeend','<aside data-rw-ide-tree style="width:235px;display:flex;flex-direction:column;height:80vh"><div style="flex:1">Explorer</div></aside>'))
await page.locator('[data-rw-ide-tree] .settings-btn').click({timeout:3000})
const modal=page.locator('.fgSettings')
await modal.screenshot({path:'../../../storage.png'})
await page.getByText('Graph settings').click()
await modal.screenshot({path:'../../../settings.png'})
await page.setViewportSize({width:340,height:480})
await page.getByRole('switch',{name:'Light theme'}).click()
await page.getByRole('spinbutton',{name:'Time range'}).fill('45')
if(await modal.evaluate(el=>el.scrollWidth>el.clientWidth||el.querySelector('.fgContent').scrollWidth>el.querySelector('.fgContent').clientWidth))throw Error('overflow')
await page.keyboard.press('Escape');await modal.waitFor({state:'hidden',timeout:2000});console.log('Settings OK')
if(process.env.TEST_MIRROR){
  for(const [key,match] of [['ssh',/SSH · sd/],['bad',/Unavailable/],['local',/Ryzen/]]){
    await page.evaluate(k=>window.swap(k),key);await page.getByText(match).first().waitFor({timeout:9500})
    if(key!=='local'&&await page.getByText(/Ryzen/).count())throw Error('Local leak')
    console.log(key,await page.locator('.status-card-sub').allTextContents())
  }
}
await page.evaluate(()=>document.querySelector('[data-rw-ide-tree]').remove())
await page.locator('[data-sidebar-scrollport] + [data-film-graph-dock] .settings-btn').waitFor({timeout:3000})
console.log('IDE → Standard OK')
}finally{cleanup();await browser.close()}
