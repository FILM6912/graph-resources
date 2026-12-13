export const Source=React.createContext(null)
const feeds=new Map()
export function createFeed(key){
if(feeds.has(key))return feeds.get(key)
const state={cpuRamHistory:[],gpuTotalHistory:[],gpuIndividualHistory:new Map(),maxHistoryLen:600,timeCounter:0,add(data){/*history*/}}
const listeners=new Set()
let timer,expiry,busy=false
const feed={state,current:null,label:'Connecting…',subscribe(fn){
  clearTimeout(expiry);listeners.add(fn);fn();if(listeners.size===1)tick()
  return ()=>{listeners.delete(fn);if(!listeners.size){clearTimeout(timer);feed.current=null;feed.label='Connecting…';expiry=setTimeout(()=>feeds.delete(key),60000)}}
}}
async function tick(){
  if(busy||!listeners.size)return
  busy=true
  const start=Date.now()
  try{
    if(document.hidden)return
    const url=new URL('api/film-graph-resources',document.baseURI)
    if(key)url.searchParams.set('workspace',key)
    const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(8500)})
    if(!response.ok)throw Error('Graph Resources: '+response.status)
    const data=await response.json()
    for(const d of [data.cpu,...data.gpu]){
      d.memoryUsage=d.memoryUsage?.toFixed(2)??'—'
      d.memoryTotal=d.memoryTotal?.toFixed(2)??'—'
      d.temperature=String(d.temperature??'')
    }
    if(!listeners.size)return
    feed.current=data;feed.label=data.source;state.add(data)
    for(const fn of listeners)fn()
  }catch(e){feed.current=null;feed.label='Unavailable · retrying…';for(const fn of listeners)fn()}finally{
    busy=false
    if(listeners.size)timer=setTimeout(tick,feed.current?Math.max(200,1000-Date.now()+start):4000)
  }
}
feeds.set(key,feed);return feed
}
export function useVSCodeApi(handle,seconds){
  const feed=React.useContext(Source)
  React.useEffect(()=>{
    const {state}=feed
    const trim=a=>a.slice(-Math.max(2,Number(seconds)||30))
    function update(){if(feed.current)handle(feed.current,{cpuRam:trim(state.cpuRamHistory),gpuTotal:trim(state.gpuTotalHistory),gpuIndividual:Object.fromEntries([...state.gpuIndividualHistory].map(([k,a])=>[k,trim(a)]))})}
    return feed.subscribe(update)
  },[handle,seconds,feed])
}
