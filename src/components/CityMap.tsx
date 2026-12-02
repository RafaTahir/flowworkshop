import { TileSelect } from '../features/voice/AnswerTiles';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Layers2, MapPin, Minus, Plus, RotateCcw } from 'lucide-react';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { projectCityGeometry, projectMapPoint, mapViewportBounds, intersectsMapBounds, type MapBounds, type MapPoint } from '../lib/cityMapGeometry';
import { createCityMapGesture, anchorMapView, clampMapView, CITY_MAP_BOUNDS } from '../lib/cityMapGesture';
import { wheelPixelDelta } from '../lib/globeGesture';
import './CityMap.css';
type MapFeature=Feature<Geometry,Record<string,string>>;
const CENTER:[number,number]=[103.845,1.295];
const BOUNDS=CITY_MAP_BOUNDS;
type CachedFeature={feature:MapFeature;path:Path2D;bounds:MapBounds;point?:MapPoint};
const NEIGHBOURHOODS=[{name:'Marina Bay',lng:103.858,lat:1.282},{name:'Chinatown',lng:103.844,lat:1.284},{name:'Orchard',lng:103.832,lat:1.304},{name:'Little India',lng:103.852,lat:1.307},{name:'Tanjong Pagar',lng:103.845,lat:1.277}];
export default function CityMap(){
 const host=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),view=useRef({lng:CENTER[0],lat:CENTER[1],zoom:1}),draw=useRef(()=>{});
 const [state,setState]=useState<'loading'|'ready'|'failed'>('loading'),[buildings,setBuildings]=useState(true),[transit,setTransit]=useState(true),[parks,setParks]=useState(true),[scale,setScale]=useState(100),[neighbourhood,setNeighbourhood]=useState('');
 const layers=useRef({buildings,transit,parks});layers.current={buildings,transit,parks};
 useEffect(()=>{draw.current();},[buildings,transit,parks]);
 useEffect(()=>{
  const element=host.current,surface=canvas.current,ctx=surface?.getContext('2d');if(!element||!surface||!ctx)return;
  let width=1,height=1,pixel=1,disposed=false,pending=0;let data:CachedFeature[]=[];const abort=new AbortController();
  const grouped:Record<string,CachedFeature[]>={};let visible:Record<string,CachedFeature[]>={};let drawingScale=1;
  const baseScale=()=>Math.min(width,height)/(.066*Math.PI/180);
  const fill=(kind:string,color:string)=>{ctx.fillStyle=color;for(const f of visible[kind]||[])ctx.fill(f.path,'evenodd');};
  const stroke=(kind:string,color:string,weight:number,filter?:(p:Record<string,string>)=>boolean)=>{ctx.strokeStyle=color;ctx.lineWidth=weight/drawingScale;const path=new Path2D();for(const f of visible[kind]||[])if(!filter||filter(f.feature.properties))path.addPath(f.path);ctx.stroke(path);};
  const render=()=>{pending=0;if(disposed)return;ctx.setTransform(pixel,0,0,pixel,0,0);ctx.fillStyle='#0b2633';ctx.fillRect(0,0,width,height);if(!data.length)return;
   drawingScale=baseScale()*view.current.zoom;const center=projectMapPoint([view.current.lng,view.current.lat]);const viewport=mapViewportBounds(view.current,width,height,baseScale());
   visible=Object.fromEntries(Object.entries(grouped).map(([kind,features])=>[kind,features.filter(f=>intersectsMapBounds(f.bounds,viewport))]));
   const screen=(point:MapPoint)=>[(point[0]-center[0])*drawingScale+width/2,(center[1]-point[1])*drawingScale+height/2];
   const xy=(point:number[])=>screen(projectMapPoint(point));
   ctx.setTransform(pixel*drawingScale,0,0,-pixel*drawingScale,pixel*(width/2-center[0]*drawingScale),pixel*(height/2+center[1]*drawingScale));
   fill('land','#1c2e35');if(layers.current.parks)fill('park','#284d43');fill('water','#0b2633');
   if(layers.current.buildings){fill('building',view.current.zoom>1.6?'#39484c':'#2c3c42');}
   stroke('waterway','#183e4a',Math.max(.7,view.current.zoom*.4));
   stroke('road','#3e4f56',Math.max(.45,view.current.zoom*.35),p=>!['motorway','trunk','primary','secondary'].includes(p.highway));
   stroke('road','#66716c',Math.max(.9,view.current.zoom*.6),p=>['secondary','tertiary'].includes(p.highway));
   stroke('road','#829184',Math.max(1.35,view.current.zoom*.8),p=>['motorway','trunk','primary'].includes(p.highway));
   if(layers.current.transit){ctx.setLineDash([4/drawingScale,4/drawingScale]);stroke('rail','#a89d7866',Math.max(.8,view.current.zoom*.4));ctx.setLineDash([]);}
   ctx.setTransform(pixel,0,0,pixel,0,0);
   const a=xy([BOUNDS[0],BOUNDS[3]]),b=xy([BOUNDS[2],BOUNDS[1]]);ctx.strokeStyle='#70939c99';ctx.lineWidth=1;ctx.setLineDash([4,7]);ctx.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);ctx.setLineDash([]);
   // Collision-aware neighbourhood labels. Source names are context, not business rankings.
   const labels:(number[])[]=[];ctx.textAlign='center';ctx.textBaseline='middle';
   for(const f of visible.place||[]){if(!f.point)continue;const p=f.feature.properties,name=p['name:en']||p.name;if(!name)continue;if(view.current.zoom<1.7&&!['suburb','quarter'].includes(p.place))continue;const [x,y]=screen(f.point);if(x<45||x>width-45||y<40||y>height-40)continue;const textWidth=name.length*6.3;if(labels.some(r=>Math.abs(r[0]-x)<(r[2]+textWidth)/2+7&&Math.abs(r[1]-y)<24))continue;labels.push([x,y,textWidth]);ctx.font=`${view.current.zoom>1.5?11:10}px Inter, system-ui, sans-serif`;ctx.strokeStyle='#14262ed9';ctx.lineWidth=4;ctx.strokeText(name,x,y);ctx.fillStyle='#b8c9c1';ctx.fillText(name,x,y);}
   if(layers.current.transit){for(const f of visible.station||[]){if(!f.point)continue;const [x,y]=screen(f.point);ctx.fillStyle='#ddc38a';ctx.beginPath();ctx.arc(x,y,2.5,0,Math.PI*2);ctx.fill();}}
   const km=baseScale()*view.current.zoom/6371;setScale(km);
  };
  draw.current=()=>{if(!pending)pending=requestAnimationFrame(render);};
  const resize=()=>{width=element.clientWidth;height=element.clientHeight;pixel=Math.min(window.devicePixelRatio||1,1.7);surface.width=width*pixel;surface.height=height*pixel;draw.current();};const observer=new ResizeObserver(resize);observer.observe(element);resize();
  fetch('/cities/singapore-centre.geojson',{signal:abort.signal}).then(r=>{if(!r.ok)throw new Error('Map unavailable');return r.json();}).then((collection:FeatureCollection)=>{if(disposed)return;data=(collection.features as MapFeature[]).flatMap(feature=>{const projected=projectCityGeometry(feature.geometry);if(!projected)return [];const path=new Path2D();for(const line of projected.paths){line.points.forEach(([x,y],index)=>{if(index===0)path.moveTo(x,y);else path.lineTo(x,y);});if(line.closed)path.closePath();}return [{feature,path,bounds:projected.bounds,point:projected.point}];});for(const f of data)(grouped[f.feature.properties.kind]||=([])).push(f);setState('ready');draw.current();}).catch(error=>{if(!disposed&&error.name!=='AbortError')setState('failed');});
  const gesture=createCityMapGesture();
  const local=(e:PointerEvent|WheelEvent)=>{const rect=surface.getBoundingClientRect();return {x:e.clientX-rect.left,y:e.clientY-rect.top};};
  const down=(e:PointerEvent)=>{if(!gesture.down(e.pointerId,local(e),e.button))return;surface.focus({preventScroll:true});surface.setPointerCapture(e.pointerId);};
  const move=(e:PointerEvent)=>{if(!gesture.has(e.pointerId))return;view.current=gesture.move(e.pointerId,local(e),view.current,width,height,baseScale());draw.current();};
  const up=(e:PointerEvent)=>{gesture.up(e.pointerId);if(surface.hasPointerCapture(e.pointerId))surface.releasePointerCapture(e.pointerId);};
  const wheel=(e:WheelEvent)=>{e.preventDefault();const point=local(e),delta=Math.max(-800,Math.min(800,wheelPixelDelta(e.deltaY,e.deltaMode,height)));view.current=anchorMapView(view.current,view.current.zoom*Math.exp(-delta*.0015),point,point,width,height,baseScale());draw.current();};
  surface.addEventListener('pointerdown',down);surface.addEventListener('pointermove',move);surface.addEventListener('pointerup',up);surface.addEventListener('pointercancel',up);surface.addEventListener('lostpointercapture',up);surface.addEventListener('wheel',wheel,{passive:false});
  return()=>{disposed=true;abort.abort();observer.disconnect();cancelAnimationFrame(pending);surface.removeEventListener('pointerdown',down);surface.removeEventListener('pointermove',move);surface.removeEventListener('pointerup',up);surface.removeEventListener('pointercancel',up);surface.removeEventListener('lostpointercapture',up);surface.removeEventListener('wheel',wheel);};
 },[]);
 const zoom=(direction:number)=>{view.current=clampMapView({...view.current,zoom:view.current.zoom*(direction>0?1.4:1/1.4)});draw.current();};
 const reset=()=>{setNeighbourhood('');view.current={lng:CENTER[0],lat:CENTER[1],zoom:1};draw.current();};
 return <div className="city-map" ref={host}><canvas ref={canvas} tabIndex={0} aria-label="Central Singapore geographic map. Drag to pan, scroll or pinch to zoom. Arrow keys pan, plus and minus zoom." onKeyDown={e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(['+','=','-','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();if(['+','=','-'].includes(e.key))zoom(e.key==='-'?-1:1);else{const step=.006/view.current.zoom;view.current.lng=Math.max(BOUNDS[0],Math.min(BOUNDS[2],view.current.lng+(e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0)));view.current.lat=Math.max(BOUNDS[1],Math.min(BOUNDS[3],view.current.lat+(e.key==='ArrowUp'?step:e.key==='ArrowDown'?-step:0)));draw.current();}}}}/>{state==='loading'&&<div className="city-map-status" role="status">Opening central Singapore…</div>}{state==='failed'&&<div className="city-map-status" role="status">The city map could not load. The business guide and globe remain available.</div>}
 <div className="city-map-heading"><span><MapPin size={13}/>CENTRAL SINGAPORE</span><small>Geographic pilot · approximately 9 × 9 km</small></div><div className="city-map-neighbourhoods"><label htmlFor="city-map-neighbourhood">Explore an area</label><TileSelect id="city-map-neighbourhood" value={neighbourhood} label="Explore an area" onChoose={answer => {setNeighbourhood(answer);const place=NEIGHBOURHOODS.find(p=>p.name===answer);if(place){view.current={lng:place.lng,lat:place.lat,zoom:3};draw.current();}}}><option value="">Choose neighbourhood</option>{NEIGHBOURHOODS.map(p=><option key={p.name}>{p.name}</option>)}</TileSelect></div>
 <div className="city-map-tools"><button aria-label="Zoom city map in" onClick={()=>zoom(1)}><Plus size={17}/></button><button aria-label="Zoom city map out" onClick={()=>zoom(-1)}><Minus size={17}/></button><button aria-label="Reset city map north up" onClick={reset}><RotateCcw size={16}/></button><span>N ↑</span></div><div className="city-map-layers"><span><Layers2 size={13}/>Map layers</span><button type="button" className="answer-switch" aria-pressed={buildings} onClick={() => setBuildings(!buildings)}>Buildings</button><button type="button" className="answer-switch" aria-pressed={parks} onClick={() => setParks(!parks)}>Parks</button><button type="button" className="answer-switch" aria-pressed={transit} onClick={() => setTransit(!transit)}>Rail</button></div>
 <div className="city-map-scale"><span style={{width:Math.min(180,scale)}}/>{scale>180?`${Math.round(180/scale*1000)} m`:'1 km'}<small>Approximate</small></div><div className="city-map-attribution"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors <ArrowUpRight size={9}/></a><span>Extract 1 Nov 2026 · not zoning, footfall or availability data</span><a href="/cities/singapore-centre.CREDITS.txt" target="_blank" rel="noopener noreferrer">Coverage & ODbL sources</a><a href="/cities/singapore-centre.geojson" download>Download geographic data</a></div></div>;
}
