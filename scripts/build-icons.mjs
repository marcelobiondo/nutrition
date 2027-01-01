import {deflateSync} from 'node:zlib';
import {writeFileSync} from 'node:fs';
const crc = bytes => {let v=0xffffffff;for(const b of bytes){v^=b;for(let k=0;k<8;k++)v=(v>>>1)^((v&1)?0xedb88320:0);}return (v^0xffffffff)>>>0;};
const chunk=(name,data)=>{const t=Buffer.from(name),len=Buffer.alloc(4),c=Buffer.alloc(4);len.writeUInt32BE(data.length);c.writeUInt32BE(crc(Buffer.concat([t,data])));return Buffer.concat([len,t,data,c]);};
// Flat, single-color brand mark, consistent with the other household apps.
const background=[43,28,24], foreground=[255,151,111];
const ellipse=(x,y,cx,cy,rx,ry,angle=0)=>{
 const dx=x-cx,dy=y-cy,c=Math.cos(angle),s=Math.sin(angle);
 return ((dx*c+dy*s)/rx)**2+((-dx*s+dy*c)/ry)**2<=1;
};
const segment=(x,y,x1,y1,x2,y2)=>{const dx=x2-x1,dy=y2-y1,t=Math.max(0,Math.min(1,((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy)));return Math.hypot(x-x1-t*dx,y-y1-t*dy);};
function mark(x,y){
 // Rounded salad bowl, stem and two leaves. Artwork fits the maskable safe zone.
 const bowl=y>=.49&&y<=.69&&ellipse(x,y,.5,.49,.29,.20);
 const rim=segment(x,y,.225,.50,.775,.50)<.025;
 const base=segment(x,y,.41,.725,.59,.725)<.022;
 const stem=segment(x,y,.50,.50,.51,.365)<.019;
 const left=ellipse(x,y,.412,.345,.13,.061,.67);
 const right=ellipse(x,y,.59,.31,.14,.066,-.65);
 return bowl||rim||base||stem||left||right;
}
for(const size of [180,192,512]){
 const pixels=Buffer.alloc(size*(size*3+1));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 let n=0;for(const sy of [.125,.375,.625,.875])for(const sx of [.125,.375,.625,.875])if(mark((x+sx)/size,(y+sy)/size))n++;
 const f=n/16,i=y*(size*3+1)+1+x*3;
 background.forEach((v,j)=>pixels[i+j]=Math.round(v*(1-f)+foreground[j]*f));
 }
 const h=Buffer.alloc(13);h.writeUInt32BE(size);h.writeUInt32BE(size,4);h[8]=8;h[9]=2;
 const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
 for(const prefix of ['icon-','nutrition-icon-'])writeFileSync(new URL('../dist/'+prefix+size+'.png',import.meta.url),png);
}
