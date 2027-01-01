import {deflateSync} from 'node:zlib';
import {writeFileSync} from 'node:fs';
const crc = bytes => {let v=0xffffffff;for(const b of bytes){v^=b;for(let k=0;k<8;k++)v=(v>>>1)^((v&1)?0xedb88320:0);}return (v^0xffffffff)>>>0;};
const chunk=(name,data)=>{const t=Buffer.from(name),len=Buffer.alloc(4),c=Buffer.alloc(4);len.writeUInt32BE(data.length);c.writeUInt32BE(crc(Buffer.concat([t,data])));return Buffer.concat([len,t,data,c]);};
const segment=(x,y,x1,y1,x2,y2)=>{const dx=x2-x1,dy=y2-y1,t=Math.max(0,Math.min(1,((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy)));return Math.hypot(x-x1-t*dx,y-y1-t*dy);};
for(const size of [180,192,512]){
 const pixels=Buffer.alloc(size*(size*3+1));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 let n=0;for(const sy of [.25,.75])for(const sx of [.25,.75]){
 const a=(x+sx)/size,b=(y+sy)/size;
 if(Math.min(segment(a,b,.34,.68,.34,.32),segment(a,b,.34,.32,.66,.68),segment(a,b,.66,.68,.66,.32))<.047)n++;
 }
 const f=n/4, i=y*(size*3+1)+1+x*3;
 [188,72,24].forEach((v,j)=>pixels[i+j]=Math.round(v*(1-f)+255*f));
 }
 const h=Buffer.alloc(13);h.writeUInt32BE(size);h.writeUInt32BE(size,4);h[8]=8;h[9]=2;
 writeFileSync(new URL('../dist/icon-'+size+'.png',import.meta.url),Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',h),chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]));
}
