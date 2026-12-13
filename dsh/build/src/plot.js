import factory from '../node_modules/react-plotly.js/factory.js'
import Plotly from 'plotly.js-basic-dist-min'
const Plot=(factory.default||factory)(Plotly)
export default function SizedPlot(props){
  const host=React.useRef(null)
  React.useEffect(()=>{
    const node=host.current,box=node.closest('[data-fg-box]')
    let timer
    function refresh(){
      clearTimeout(timer)
      if(box?.dataset.dragging)return
      timer=setTimeout(()=>{
        const plot=node.firstElementChild
        if(!box?.dataset.dragging&&plot?._fullLayout&&node.clientHeight>0)Plotly.relayout(plot,{autosize:true}).catch(()=>{})
      },65)
    }
    const observer=new ResizeObserver(refresh);observer.observe(node)
    box?.addEventListener('fg-end',refresh)
    return ()=>{clearTimeout(timer);observer.disconnect();box?.removeEventListener('fg-end',refresh)}
  },[])
  return React.createElement('div',{ref:host,style:{height:'100%',width:'100%',overflow:'hidden'}},React.createElement(Plot,{...props,useResizeHandler:false,config:{...props.config,responsive:false}}))
}
