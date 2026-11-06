export interface MapView { lng:number; lat:number; zoom:number }
export interface MapPoint { x:number; y:number }
export const CITY_MAP_BOUNDS=[103.805,1.255,103.885,1.335] as const;
const R=Math.PI/180;
const merc=(lat:number)=>Math.log(Math.tan(Math.PI/4+lat*R/2));
export function clampMapView(view:MapView):MapView {
 return {lng:Math.max(CITY_MAP_BOUNDS[0],Math.min(CITY_MAP_BOUNDS[2],view.lng)),lat:Math.max(CITY_MAP_BOUNDS[1],Math.min(CITY_MAP_BOUNDS[3],view.lat)),zoom:Math.max(.7,Math.min(10,view.zoom))};
}
/** Keep the geographic point under the old pointer centroid under the new one. */
export function anchorMapView(view:MapView,nextZoom:number,from:MapPoint,to:MapPoint,width:number,height:number,baseScale:number):MapView {
 if(![view.lng,view.lat,view.zoom,nextZoom,from.x,from.y,to.x,to.y,width,height,baseScale].every(Number.isFinite)||view.zoom<=0||baseScale<=0)return {...view};
 const zoom=Math.max(.7,Math.min(10,nextZoom)),oldScale=baseScale*view.zoom,newScale=baseScale*zoom;
 const lng=view.lng+(from.x-width/2)/oldScale/R-(to.x-width/2)/newScale/R;
 const latitude=merc(view.lat)-(from.y-height/2)/oldScale+(to.y-height/2)/newScale;
 return clampMapView({lng,lat:Math.atan(Math.sinh(latitude))/R,zoom});
}
export function createCityMapGesture(){
 const points=new Map<number,MapPoint>();
 const midpoint=(pair:MapPoint[])=>({x:(pair[0].x+pair[1].x)/2,y:(pair[0].y+pair[1].y)/2});
 const distance=(pair:MapPoint[])=>Math.hypot(pair[0].x-pair[1].x,pair[0].y-pair[1].y);
 return {
  down(id:number,point:MapPoint,button=0){if(button!==0||points.size>=2||points.has(id))return false;points.set(id,point);return true;},
  up(id:number){points.delete(id);},
  size:()=>points.size,
  has:(id:number)=>points.has(id),
  move(id:number,point:MapPoint,view:MapView,width:number,height:number,baseScale:number):MapView {
   const before=points.get(id);if(!before)return {...view};
   const previous=[...points.values()];points.set(id,point);
   if(points.size===2){const current=[...points.values()],oldDistance=distance(previous);const nextZoom=oldDistance<1?view.zoom:view.zoom*distance(current)/oldDistance;return anchorMapView(view,nextZoom,midpoint(previous),midpoint(current),width,height,baseScale);}
   return anchorMapView(view,view.zoom,before,point,width,height,baseScale);
  },
 };
}
