export interface SphereTextureInput {width:number;height:number;cx:number;cy:number;radius:number;lat:number;lng:number;layer:'day'|'night'}
export interface TexturePixels {width:number;height:number;data:Uint8ClampedArray}
/** Pure inverse-sphere texture sampling, shared with the software renderer's tests. */
export function sampleEarthSphere(input:SphereTextureInput,texture:TexturePixels):Uint8ClampedArray{
 const {width,height,cx,cy,radius,lat,lng}=input;
 const pixels=new Uint8ClampedArray(width*height*4),source=texture.data;
 if(radius<=0||!Number.isFinite(radius))return pixels;
 const rad=Math.PI/180,sinLat=Math.sin(lat*rad),cosLat=Math.cos(lat*rad),sinLng=Math.sin(lng*rad),cosLng=Math.cos(lng*rad);
 const minX=Math.max(0,Math.floor(cx-radius)),maxX=Math.min(width,Math.ceil(cx+radius)),minY=Math.max(0,Math.floor(cy-radius)),maxY=Math.min(height,Math.ceil(cy+radius));
 const night=input.layer==='night';
 for(let y=minY;y<maxY;y++){
  const ny=(cy-y)/radius;
  for(let x=minX;x<maxX;x++){
   const nx=(x-cx)/radius,square=1-nx*nx-ny*ny;if(square<0)continue;
   const nz=Math.sqrt(square),forward=nz*cosLat-ny*sinLat;
   const latitude=Math.asin(Math.max(-1,Math.min(1,ny*cosLat+nz*sinLat)));
   const longitude=Math.atan2(forward*sinLng+nx*cosLng,forward*cosLng-nx*sinLng);
   const u=Math.max(0,Math.min(texture.width-1,Math.floor((longitude+Math.PI)/(2*Math.PI)*texture.width)));
   const v=Math.max(0,Math.min(texture.height-1,Math.floor((Math.PI/2-latitude)/Math.PI*texture.height)));
   const s=(v*texture.width+u)*4,d=(y*width+x)*4;
   // Fixed studio light. This is not a live solar terminator.
   const light=night?.96:.32+.68*Math.max(0,-nx*.32+ny*.24+nz*.91);
   pixels[d]=Math.min(255,source[s]*light);pixels[d+1]=Math.min(255,source[s+1]*light);pixels[d+2]=Math.min(255,source[s+2]*light+5);pixels[d+3]=Math.min(255,square*radius*180);
  }
 }
 return pixels;
}
