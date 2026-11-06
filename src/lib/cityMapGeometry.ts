import type { Geometry } from 'geojson';
export type MapPoint=[number,number];
export type MapBounds=[number,number,number,number];
export interface ProjectedMapGeometry { bounds:MapBounds; paths:{points:MapPoint[];closed:boolean}[]; point?:MapPoint }
export function projectMapPoint(coordinates:readonly number[]):MapPoint {
 const [lng,lat]=coordinates;
 if(!Number.isFinite(lng)||!Number.isFinite(lat)||Math.abs(lng)>180||Math.abs(lat)>=90)throw new Error('Invalid geographic coordinate');
 return [lng*Math.PI/180,Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))];
}
/** Project geometry once. Browser Path2D then retains these world coordinates across all views. */
export function projectCityGeometry(geometry:Geometry):ProjectedMapGeometry|null {
 const paths:ProjectedMapGeometry['paths']=[];let point:MapPoint|undefined;
 const bounds:MapBounds=[Infinity,Infinity,-Infinity,-Infinity];
 const projected=(input:readonly number[])=>{const p=projectMapPoint(input);bounds[0]=Math.min(bounds[0],p[0]);bounds[1]=Math.min(bounds[1],p[1]);bounds[2]=Math.max(bounds[2],p[0]);bounds[3]=Math.max(bounds[3],p[1]);return p;};
 const line=(points:number[][],closed=false)=>{if(points.length)paths.push({points:points.map(projected),closed});};
 const visit=(value:Geometry)=>{switch(value.type){
  case 'Point':point=projected(value.coordinates);break;
  case 'MultiPoint':value.coordinates.forEach(projected);break;
  case 'LineString':line(value.coordinates);break;
  case 'MultiLineString':value.coordinates.forEach(points=>line(points));break;
  case 'Polygon':value.coordinates.forEach(points=>line(points,true));break;
  case 'MultiPolygon':value.coordinates.forEach(polygon=>polygon.forEach(points=>line(points,true)));break;
  case 'GeometryCollection':value.geometries.forEach(visit);break;
 }};
 try{visit(geometry);}catch{return null;}
 return bounds.every(Number.isFinite)?{bounds,paths,point}:null;
}
export function mapViewportBounds(view:{lng:number;lat:number;zoom:number},width:number,height:number,baseScale:number,padding=12):MapBounds {
 const [x,y]=projectMapPoint([view.lng,view.lat]),scale=baseScale*view.zoom;
 if(!(scale>0)||!Number.isFinite(scale)||!(width>0)||!(height>0))throw new Error('Invalid map viewport');
 const dx=(width/2+padding)/scale,dy=(height/2+padding)/scale;
 return [x-dx,y-dy,x+dx,y+dy];
}
export function intersectsMapBounds(feature:MapBounds,viewport:MapBounds):boolean {
 return feature[0]<=viewport[2]&&feature[2]>=viewport[0]&&feature[1]<=viewport[3]&&feature[3]>=viewport[1];
}
