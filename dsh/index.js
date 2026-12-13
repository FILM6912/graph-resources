import os from 'node:os'
import {remoteReader} from './remote.js'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {statfs,readFile} from 'node:fs/promises'
import {join} from 'node:path'
const run=promisify(execFile), win=process.platform==='win32'
const system=join(process.env.SystemRoot || 'C:\\Windows','System32')
const opts={windowsHide:true,timeout:3000,maxBuffer:128*1024}
const gib=n=>n/2**30
async function disks(){
  let roots=['/']
  if(win){
    const {stdout}=await run(join(system,'WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-Command','[IO.DriveInfo]::GetDrives() | Where-Object { $_.DriveType -eq "Fixed" -and $_.IsReady } | ForEach-Object { $_.Name }'],opts)
    roots=stdout.trim().split(/\s+/).filter(p=>/^[A-Z]:\\$/i.test(p))
  }else if(process.platform==='linux'){
    for(const line of (await readFile('/proc/mounts','utf8')).split('\n')){
      const [device,dir]=line.split(' ')
      if(device.startsWith('/dev/') && dir!=='/' && !dir.startsWith('/snap/')) roots.push(dir.replaceAll('\\040',' '))
    }
  }
  return (await Promise.all(roots.map(async drive_name=>{
    try{const {blocks,bfree,bsize}=await statfs(drive_name)
      if(blocks>0)return {drive_name,total_Size:gib(blocks*bsize),use_Size:gib((blocks-bfree)*bsize)}
    }catch{}
  }))).filter(Boolean)
}
export function parseGpu(text){
  return text.trim().split(/\r?\n/).filter(Boolean).map(line=>{
    const parts=line.split(/,\s*/), [gpuUsage,used,total,temperature]=parts.splice(-4).map(v=>Number.isFinite(parseFloat(v))?parseFloat(v):null)
    return {device:parts.join(', '),gpuUsage,memoryUsage:used==null?null:used/1024,memoryTotal:total?total/1024:null,temperature}
  })
}
async function gpu(){
  const {stdout}=await run(win?join(system,'nvidia-smi.exe'):'/usr/bin/nvidia-smi',['--query-gpu=name,utilization.gpu,memory.used,memory.total,temperature.gpu','--format=csv,noheader,nounits'],opts)
  return parseGpu(stdout)
}
function ticks(){const cores=os.cpus();let idle=0,total=0
  for(const {times} of cores){idle+=times.idle; total+=Object.values(times).reduce((a,b)=>a+b,0)}
  return {idle,total,cpuName:cores[0]?.model||os.arch()}
}
export function sampler(){
  let prev=ticks(),drive=[],nextDisk=0,pending,until=0
  async function sample(){
    const [cards]=await Promise.all([gpu().catch(()=>[]),Date.now()>nextDisk && disks().then(v=>{drive=v}).catch(()=>{drive=[]}).finally(()=>{nextDisk=Date.now()+30000})])
    const now=ticks(),delta=now.total-prev.total
    const cpuUsage=delta>0?Math.max(0,Math.min(100,100*(1-(now.idle-prev.idle)/delta))):null
    prev=now
    const total=os.totalmem()
    return {time:Date.now(),cpu:{cpuName:now.cpuName,cpuUsage,memoryUsage:gib(total-os.freemem()),memoryTotal:gib(total)},gpu:cards,drive}
  }
  return ()=>{
    if(!pending || Date.now()>=until){until=Infinity;pending=sample().finally(()=>{until=Date.now()+700})}
    return pending
  }
}
export const inject=['connection','workspaceRegistry']
export function apply(ctx){
  const read=sampler(),remote=remoteReader(parseGpu)
  ctx.effect(()=>()=>remote.dispose())
  ctx.effect(()=>ctx.connection.fetch.register({path:'/api/film-graph-resources',methods:['GET'],requestBody:'buffered',
    async fetch(request){
      const id=new URL(request.url).searchParams.get('workspace')
      const ws=id?ctx.workspaceRegistry.get(id):null
      if(id&&!ws)return Response.json({error:'Workspace unavailable'},{status:404})
      try{
        const data=ws&&/[\\/]remote-workspaces[\\/]/i.test(ws.path)?await remote.read(ws.path):{...await read(),source:'Local'}
        return Response.json(data,{headers:{'Cache-Control':'no-store'}})
      }catch{return Response.json({error:'SSH unavailable'},{status:503})}
    }
  }))
}
