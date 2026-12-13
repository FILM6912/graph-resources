import {build} from 'esbuild'
import {readFileSync as read} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(dirname(fileURLToPath(import.meta.url)))
const src=resolve('../../webview-ui/src')
const css=read(src+'/index.css','utf8').replace(/:root|(?<![\w-])(?:html|body)\b|#root/g,':scope')+read('settings.css','utf8')
const accumulate=read('../../extension.js','utf8').split('_accumulateHistory(data) {')[1].split(/\r?\n    }/)[0]
await build({absWorkingDir:process.cwd(),tsconfigRaw:{compilerOptions:{jsx:'react'}}, entryPoints:['entry.jsx'],outfile:'../client.js',bundle:true,minify:true,format:'cjs',external:['react','react-dom'],jsx:'transform',jsxFactory:'React.createElement',inject:['./react.js'],
  banner:{js:`window.__ModuleLoader__.load({id:'@film6912/dsh-graph-resources',factory(require){const module={exports:{}},exports=module.exports;`},footer:{js:'return module.exports}})'},
  define:{'process.env.NODE_ENV':'"production"',STYLE:JSON.stringify('@scope (.filmGraph) { '+css+' } .filmSmall .filmGraph .header{padding:3px} .filmSmall .filmGraph .chart-container{max-height:clamp(150px,15vh,200px)}')},
  alias:{'react-plotly.js':resolve('plot.js')},plugins:[{name:'dsh',setup(b){
    b.onLoad({filter:/App\.tsx$/},({path})=>({loader:'tsx',contents:read(path,'utf8')
      .replace(/  useEffect\(\(\) => \{[\s\S]*?\[settings.theme\]\);/,'')
      .replace("'./hooks/useVSCodeApi'",JSON.stringify(resolve('feed.js')))
      .replace("'./components/SettingsPopup'",JSON.stringify(resolve('settings.jsx')))
      .replace('useVSCodeApi(handleData);','useVSCodeApi(handleData, settings.time);')
      .replace('    <>','    <div className={`filmGraph ${settings.theme}`}>').replace('    </>','    </div>')}))
    b.onLoad({filter:/feed\.js$/},({path})=>({contents:read(path,'utf8').replace('/*history*/',()=>accumulate)}))
  }}]})
