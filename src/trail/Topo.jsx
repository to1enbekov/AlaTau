import {projection,unproject,xy} from './geo'
import {useEffect,useState,useMemo} from 'react'
import {useTranslation} from 'react-i18next'
export default function Topo({track,layers,pins=[],reports=[],pick,focus,onReport}){
 const {t}=useTranslation()
 const [paths,setPaths]=useState([])
 useEffect(()=>{fetch('/paths.geojson').then(r=>r.json()).then(d=>setPaths(d.geometry.coordinates)).catch(()=>{})},[])
 const coords=line=>line.map(p=>projection(p).map(n=>n.toFixed(1)).join(',')).join(' ')
 const pathsLayer=useMemo(()=>paths.map((line,i)=><polyline key={i} points={coords(line)}/>),[paths])
 const dots=reports.filter(p=>layers.coverage||!['signal','offline'].includes(p.kind))
 return <div className="topo"><svg viewBox="0 0 1000 900" preserveAspectRatio="none" onClick={e=>{
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse());pick?.(unproject([p.x,p.y]))
 }}>
 <g className="sidepaths">{pathsLayer}</g>
 {layers.routes&&<><polyline className="halo" points={coords(track.line)}/><polyline className="route" points={coords(track.line)}/></>}
 {layers.heat&&dots.map(p=><circle key={p.id} cx={projection(xy(p))[0]} cy={projection(xy(p))[1]} r="98" fill="var(--color-danger)" opacity=".18"/>)}
 </svg>
 {[...pins,...(layers.hazards?dots:[]),...(focus?[{...focus,label:'+'}]:[])].map((p,i)=>{
 const [x,y]=projection(xy(p))
 if(x<0||x>1000||y<0||y>900)return null
 const offset=p.index?(p.index%2?1:-1)*(p.index<3?56:95):0
 const shift=p.index?(p.index<3?36:-28):0
 return <div key={i} className="anchor" style={{left:x/10+'%',top:y/9+'%'}}>
 {p.index&&<><span className="anchorDot"/><i style={{width:Math.hypot(offset,shift),transform:'rotate('+Math.atan2(shift,offset)+'rad)'}}/></>}
 <button className={'pin '+(p.kind?'riskPin':'')} style={{left:offset,top:shift}} aria-label={p.label||p.kind} onClick={()=>p.kind?onReport?.(p):pick?.(p)}>{p.label||'!'}</button></div>})}
 <span className="credit">{t('mapLite')} · <a href="https://www.openstreetmap.org/copyright">© OSM</a> · AWS DEM</span></div>
}
