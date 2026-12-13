import {build} from 'esbuild'
import {readFileSync as read} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(dirname(fileURLToPath(import.meta.url)))
const src=resolve('../../webview-ui/src')
const css=read(src+'/index.css','utf8').replace(/:root|(?<![\w-])(?:html|body)\b|#root/g,':scope')+read('src/settings.css','utf8')
const accumulate=read('../../extension.js','utf8').split('_accumulateHistory(data) {')[1].split(/\r?\n    }/)[0]
await build({absWorkingDir:process.cwd(),tsconfigRaw:{compilerOptions:{jsx:'react'}}, entryPoints:['src/entry.jsx'],outfile:'../client.js',bundle:true,minify:true,format:'cjs',external:['react','react-dom'],jsx:'transform',jsxFactory:'React.createElement',inject:['./src/react.js'],
  banner:{js:`window.__ModuleLoader__.load({id:'@film6912/dsh-graph-resources',factory(require){const module={exports:{}},exports=module.exports;`},footer:{js:'return module.exports}})'},
  define:{'process.env.NODE_ENV':'"production"',STYLE:JSON.stringify('@scope (.filmGraph) { '+css+' } .filmSmall .filmGraph .header{padding:3px} .filmGraph .charts-auto{min-height:0;overflow:hidden}.filmGraph .charts-auto .chart-container{container-type:size;flex:1 1 0;min-height:0;transition:none}.filmGraph .charts-auto .chart-plot-wrap{overflow:hidden}@container (max-height:110px){.filmGraph .charts-auto :is(.status-card-sub,.chart-stat-device){display:none}.filmGraph .charts-auto .chart-stat-col{flex-direction:row;align-items:center;gap:3px}.filmGraph .charts-auto .chart-individual-head{padding-bottom:0}}@container (max-height:46px){.filmGraph .charts-auto .chart-plot-wrap{display:none}.filmGraph .charts-auto .chart-head-stats{margin:auto 0}} .fgGrip{height:12px;display:grid;place-items:center;cursor:ns-resize;touch-action:none;user-select:none;-webkit-app-region:no-drag}.fgGrip:before{content:"";width:40px;height:3px;border-radius:4px;background:currentColor;opacity:.35}.fgGrip:is(:hover,:focus-visible,:active):before{background:#58a6ff;opacity:1}')},
  alias:{'react-plotly.js':resolve('src/plot.js')},plugins:[{name:'dsh',setup(b){
    b.onLoad({filter:/App\.tsx$/},({path})=>({loader:'tsx',contents:read(path,'utf8')
      .replace(/  useEffect\(\(\) => \{[\s\S]*?\[settings.theme\]\);/,'')
      .replace("'./hooks/useVSCodeApi'",JSON.stringify(resolve('src/feed.js')))
      .replace("'./components/SettingsPopup'",JSON.stringify(resolve('src/settings.jsx')))
      .replace('useVSCodeApi(handleData);','useVSCodeApi(handleData, settings.time);')
      .replace('    <>','    <div className={`filmGraph ${settings.theme}`}>').replace('    </>','    </div>')}))
    b.onLoad({filter:/feed\.js$/},({path})=>({contents:read(path,'utf8').replace('/*history*/',()=>accumulate)}))
  }}]})
