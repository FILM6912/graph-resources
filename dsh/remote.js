import {spawn,execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {join,relative,resolve} from 'node:path'
import {homedir} from 'node:os'
import {readFile} from 'node:fs/promises'
import {createInterface} from 'node:readline'
const ssh=process.platform==='win32'?join(process.env.SystemRoot||'C:\\Windows','System32/OpenSSH/ssh.exe'):'/usr/bin/ssh'
const options=['-T','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=5','-o','ClearAllForwardings=yes','-o','ForwardAgent=no']
const program=`import os,time,json,subprocess,sys,select
def ticks():
    a=list(map(int,open('/proc/stat').readline().split()[1:9]))
    return sum(a),a[3]+a[4]
name=next((s.split(':',1)[1].strip() for s in open('/proc/cpuinfo') if s.startswith('model name')),os.uname().machine)
prev=ticks()
time.sleep(.18)
while True:
    m={l.split(':')[0]:int(l.split()[1])/1048576 for l in open('/proc/meminfo')}
    total,idle=ticks()
    cpu=dict(cpuName=name,cpuUsage=max(0,min(100,100*(1-(idle-prev[1])/max(1,total-prev[0])))),memoryUsage=m['MemTotal']-m['MemAvailable'],memoryTotal=m['MemTotal'])
    prev=total,idle
    drives=[]
    for path in sorted({'/'}|{l.split()[1].replace(chr(92)+'040',' ') for l in open('/proc/mounts') if l.startswith('/dev/') and not l.split()[1].startswith('/snap/')}):
        try:
            d=os.statvfs(path)
            if d.f_blocks: drives.append(dict(drive_name=path,total_Size=d.f_blocks*d.f_frsize/2**30,use_Size=(d.f_blocks-d.f_bfree)*d.f_frsize/2**30))
        except OSError: pass
    try: gpu=subprocess.check_output(['nvidia-smi','--query-gpu=name,utilization.gpu,memory.used,memory.total,temperature.gpu','--format=csv,noheader,nounits'],timeout=3,text=True,stderr=subprocess.DEVNULL)
    except (OSError,subprocess.SubprocessError): gpu=''
    print(json.dumps(dict(cpu=cpu,drive=drives,gpu=gpu)),flush=True)
    if not select.select([sys.stdin],[],[],12)[0] or not sys.stdin.readline(): break`
const command=`python3 -u -c "import base64;exec(base64.b64decode('${Buffer.from(program).toString('base64')}'))"`
export function remoteReader(parseGpu){
  const streams=new Map()
  function close(s){
    if(streams.get(s.key)===s)streams.delete(s.key)
    clearTimeout(s.timeout);s.child?.kill();s.reject?.(Error('SSH disconnected'));s.reject=null
  }
  async function connect(s,meta){
    const args=[...options,meta.alias]
    const {stdout}=await promisify(execFile)(ssh,['-G',...args],{windowsHide:true,timeout:3000})
    const config=Object.fromEntries(stdout.split(/\r?\n/).map(l=>l.split(' ')))
    if(config.hostname!==meta.host||config.user!==meta.username||Number(config.port)!==Number(meta.port)||streams.get(s.key)!==s)throw Error('SSH binding changed')
    const child=s.child=spawn(ssh,[...args,command],{windowsHide:true,stdio:['pipe','pipe','ignore']})
    for(const emitter of [child,child.stdin,child.stdout])emitter.on('error',()=>close(s))
    child.on('close',()=>close(s))
    createInterface({input:child.stdout}).on('line',line=>{
      try{
        const data=JSON.parse(line)
        if(!data.cpu||!Array.isArray(data.drive))return
        data.gpu=parseGpu(data.gpu);data.time=Date.now();data.source='SSH · '+meta.alias
        clearTimeout(s.timeout);s.timeout=setTimeout(()=>close(s),10000)
        s.resolve(data);s.pending=null;s.reject=null
      }catch{}
    })
  }
  return {dispose(){for(const s of streams.values())close(s)},async read(path){
    const root=resolve(process.env.DSH_HOME||join(homedir(),'.dsh'),'remote-workspaces')
    const rel=relative(root,path)
    if(!rel||rel.startsWith('..')||resolve(root,rel)!==resolve(path))throw Error('Unknown mirror')
    const meta=JSON.parse(await readFile(join(path,'.dsh-remote-meta.json'),'utf8'))
    if(!/^[a-zA-Z0-9_][\w.-]*$/.test(meta.alias||''))throw Error('Missing SSH config alias')
    const key=JSON.stringify([meta.alias,meta.host,meta.port,meta.username])
    let s=streams.get(key)
    if(!s){s={key};streams.set(key,s)}
    if(!s.pending){
      clearTimeout(s.timeout);s.timeout=setTimeout(()=>close(s),7500)
      s.pending=new Promise((resolve,reject)=>{s.resolve=resolve;s.reject=reject})
      if(s.child)s.child.stdin.write('\n');else connect(s,meta).catch(()=>close(s))
    }
    return s.pending
  }}
}
