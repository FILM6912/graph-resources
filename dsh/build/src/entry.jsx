import App from '../../../webview-ui/src/App'
import {Source,createFeed} from './feed.js'
import {createPortal} from 'react-dom'
const id='film-graph-resources'
const sizeKey=id+'.dock-height'
function ResizeHandle({box,height,setHeight}){
  const drag=React.useRef(null)
  const clamp=value=>Math.max(130,Math.min(Math.round(innerHeight*.7),Math.round(value)))
  function resize(value){
    setHeight(value==null?null:clamp(value))
  }
  function finish(){
    const d=drag.current
    if(!d)return
    cancelAnimationFrame(d.frame);drag.current=null
    delete box.current.dataset.dragging
    if(d.next!=null){box.current.style.height=d.next+'px';resize(d.next)}
    box.current.dispatchEvent(new Event('fg-end'))
  }
  React.useEffect(()=>()=>cancelAnimationFrame(drag.current?.frame),[])
  React.useEffect(()=>{
    try{if(height===null)localStorage.removeItem(sizeKey);else localStorage.setItem(sizeKey,String(height))}catch{}
  },[height])
  return <div className="fgGrip" role="separator" aria-label="Graph height" aria-orientation="horizontal" tabIndex={0}
    title="ลากขึ้นเพื่อขยาย ลากลงเพื่อย่อ · ดับเบิลคลิกเพื่อคืนขนาดเดิม"
    onPointerDown={e=>{
      if(e.button!==0||!e.isPrimary)return
      e.currentTarget.setPointerCapture(e.pointerId)
      box.current.dataset.dragging='true'
      drag.current={id:e.pointerId,y:e.clientY,h:box.current.offsetHeight}
    }}
    onPointerMove={e=>{const d=drag.current;if(d?.id!==e.pointerId)return
      d.next=clamp(d.h+d.y-e.clientY)
      if(!d.frame)d.frame=requestAnimationFrame(()=>{d.frame=0;box.current.style.height=d.next+'px'})
    }}
    onLostPointerCapture={finish} onDoubleClick={()=>resize(null)}
    onKeyDown={e=>{
      if(!['ArrowUp','ArrowDown','Home'].includes(e.key))return
      e.preventDefault();e.stopPropagation()
      resize(e.key==='Home'?null:box.current.offsetHeight+(e.key==='ArrowUp'?16:-16))
    }}/>
}
function Graph({small=false,useSessions,useWorkspaces}){
  const [height,setHeight]=React.useState(()=>{try{return Number(localStorage.getItem(sizeKey))||null}catch{return null}})
  const sid=useSessions(s=>{
    let row=Object.values(s.byId).find(r=>r?.retainedBy?.mainView>0)
    const seen=new Set()
    while(row&&['side','subagent'].includes(row.origin)&&s.byId[row.parentId]&&!seen.has(row.id)){
      seen.add(row.id);row=s.byId[row.parentId]
    }
    return row?.id
  })
  const ws=useWorkspaces(s=>s.phase==='ready'?s.items.find(w=>w.sessionIds.includes(sid)):null)
  const key=ws===null?null:ws?.workspaceId||''
  const feed=React.useMemo(()=>key===null?null:createFeed(key),[key])
  const [status,setStatus]=React.useState(null)
  React.useEffect(()=>feed?.subscribe(()=>setStatus({feed,label:feed.label,ok:!!feed.current})),[feed])
  const active=feed&&status?.feed===feed?status:null
  const box=React.useRef(null)
  return <div data-fg-box="" ref={box} style={{height:small?(height??'min(36vh, 400px)'):'100%',maxHeight:small?'70vh':undefined,width:'100%',minHeight:0}}>
    <style>{STYLE}</style>
    {small&&<ResizeHandle box={box} height={height} setHeight={setHeight}/>}
    <div style={{fontSize:11,padding:'3px 10px',height:22,boxSizing:'border-box',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{active?.label||'Connecting…'}{ws?.title?' · '+ws.title:''}</div>
    <div className={small?'filmSmall':''} style={{height:small?'calc(100% - 34px)':'calc(100% - 22px)'}}>{active?.ok&&<Source.Provider value={feed}><App key={key}/></Source.Provider>}</div>
  </div>
}
function Sidebar({useSessions,useWorkspaces}){
  const [mount,setMount]=React.useState(null)
  React.useEffect(()=>{
    const el=document.createElement('div')
    el.dataset.filmGraphDock=''
    el.style.cssText='flex:none;min-width:0;width:100%;pointer-events:auto'
    const selector='[data-rw-ide-tree],[data-sidebar-scrollport]'
    function attach(){
      const tree=document.querySelector('[data-rw-ide-tree]')
      const port=document.querySelector('[data-sidebar-scrollport]')
      if(tree){if(el.parentNode!==tree)tree.append(el)}
      else if(port){if(port.nextElementSibling!==el)port.after(el)}
      else{el.remove();setMount(null);return}
      setMount(el)
    }
    const observer=new MutationObserver(records=>{
      for(const r of records)for(const node of [...r.addedNodes,...r.removedNodes]){
        if(node.nodeType===1&&(node.matches(selector)||node.querySelector(selector))){attach();return}
      }
    })
    observer.observe(document.body,{childList:true,subtree:true})
    attach()
    return ()=>{observer.disconnect();el.remove()}
  },[])
  return mount?createPortal(<Graph small useSessions={useSessions} useWorkspaces={useWorkspaces}/>,mount):null
}
function Icon({size=18}){return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M2 13h5l3-9 4 16 3-10 2 3h3"/></svg>}
export const inject=['slots']
export function apply(ctx){
  ctx.slots.inject('shell.overlay',()=>ctx.slots.register({name:'shell.overlay',id,order:11},Sidebar))
  ctx.slots.inject('main',()=>ctx.slots.register({name:'main',key:id},Graph))
  ctx.slots.inject('sidebar.panellist',()=>ctx.slots.register({name:'sidebar.panellist',id,label:'Graph Resources',order:25},Icon))
}
