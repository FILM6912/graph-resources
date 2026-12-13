function Field({label,value,min,max,unit,save}){
  const [draft,set]=React.useState(String(value))
  return <label className="fgField">{label}<span><input aria-label={label} type="number" min={min} max={max} value={draft}
    onChange={e=>{set(e.target.value);if(e.target.value!==''&&e.target.validity.valid)save(+e.target.value)}}
    onBlur={()=>{const n=draft===''?value:Math.min(max,Math.max(min,Math.round(+draft)));set(String(n));save(n)}}/>{unit}</span></label>
}
function Switch({label,on,change}){
  return <button className="fgSwitch" role="switch" aria-checked={on} onClick={()=>change(!on)}>{label}<i/></button>
}
function Drive({drive_name,total_Size,use_Size}){
  const total=Number(total_Size),used=Number(use_Size)
  if(!(total>0)||!Number.isFinite(used))return null
  const pct=Math.min(100,Math.max(0,100*used/total))
  return <div className="fgDisk">
    <div><b>{drive_name}</b><span>{used.toFixed(1)} / {total.toFixed(1)} GiB</span><strong>{pct.toFixed(1)}%</strong></div>
    <div role="meter" aria-label={drive_name} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><i style={{width:pct+'%',background:pct>=90?'#ef7066':pct>=80?'#e6aa53':'#39b991'}}/></div>
    <small>{(total-used).toFixed(1)} GiB free</small>
  </div>
}
export function SettingsPopup({isOpen,onClose,settings:s,onUpdateSettings:update,drives}){
  const dialog=React.useRef(null)
  const [storage,tab]=React.useState(true)
  React.useEffect(()=>{
    if(!isOpen)return
    const el=dialog.current;el.showModal()
    return ()=>el.close()
  },[isOpen])
  if(!isOpen)return null
  const toggle=(key,label)=><Switch key={key} label={label} on={s[key]} change={v=>update({[key]:v})}/>
  const field=(key,label,min,max,unit)=><Field key={key} label={label} value={s[key]} min={min} max={max} unit={unit} save={v=>update({[key]:v})}/>
  return <dialog className="fgSettings" ref={dialog} aria-label="Graph Resources" onCancel={onClose} onClick={e=>{if(e.target===dialog.current)onClose()}}>
    <div className="fgTop"><b>Graph Resources</b><button aria-label="Close" onClick={onClose}>×</button></div>
    <div className="fgTabs">{['Storage','Graph settings'].map((name,i)=><button key={name} aria-pressed={storage===(i===0)} onClick={()=>tab(i===0)}>{name}</button>)}</div>
    <div className="fgContent" key={String(storage)}>
      {storage?drives.length?drives.map(d=><Drive key={d.drive_name} {...d}/>):'No drives detected':<>
        <h3>Graphs</h3><div className="fgPairs">{toggle('showCpuRamGraph','CPU & RAM')}{toggle('showTotalGpu','Total GPU')}
        <Switch label="Individual GPU" on={s.showGpuVramGraph&&s.gpuNValue>0} change={v=>update({showGpuVramGraph:v,gpuNValue:Math.max(1,s.gpuNValue)})}/>
        {s.showGpuVramGraph&&s.gpuNValue>0&&field('gpuNValue','GPU count',1,128,'')}</div>
        <h3>Metrics</h3><div className="fgPairs">{toggle('showCpu','CPU usage')}{toggle('showSystemVram','RAM usage')}{toggle('showGpus','GPU usage')}{toggle('showGpuVram','VRAM usage')}{toggle('showTemp','GPU temp')}</div>
        <h3>Display</h3><div className="fgPairs"><Switch label="Light theme" on={s.theme==='light'} change={v=>update({theme:v?'light':'dark'})}/><Switch label="Auto height" on={s.chartHeightMode==='auto'} change={v=>update({chartHeightMode:v?'auto':'custom'})}/></div>
        {s.chartHeightMode==='custom'&&field('chartHight','Chart height',120,1000,'px')}{field('time','Time range',2,90,'s')}
      </>}
    </div>
  </dialog>
}
