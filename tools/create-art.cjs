'use strict';
// Deterministic vector sculpture: a folded continuous page, lit in three dimensions.
const fs = require('node:fs');
const path = require('node:path');
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>mul(a,1/Math.hypot(...a));
const rotate=p=>{
 let [x,y,z]=p;
 let a=-.56;[x,y]=[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
 a=.99;[y,z]=[y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)];
 a=-.32;[x,z]=[x*Math.cos(a)+z*Math.sin(a),-x*Math.sin(a)+z*Math.cos(a)];
 return [x,y,z];
};
const surface=(u,v)=>{
 const w=.78*v;
 const theta=u*2*Math.PI;
 const r=1.82+w*Math.cos(theta/2);
 return rotate([r*Math.cos(theta),r*Math.sin(theta),w*Math.sin(theta/2)*1.45]);
};
const light=unit([-1.2,-1.8,3]),secondary=unit([1.7,-.3,1.6]);
const polygons=[];
const segments=220,rows=18;
for(let i=0;i<segments;i++)for(let j=0;j<rows;j++){
 const u=i/segments,v=-1+2*j/rows,du=1/segments,dv=2/rows;
 const vertices=[surface(u,v),surface(u+du,v),surface(u+du,v+dv),surface(u,v+dv)];
 let normal=unit(cross(sub(vertices[1],vertices[0]),sub(vertices[3],vertices[0])));
 const front=normal[2]>=0;if(!front)normal=mul(normal,-1);
 const diffuse=Math.max(0,dot(normal,light));
 const side=Math.max(0,dot(normal,secondary));
 const half=unit(add(light,[0,0,1]));
 const specular=Math.pow(Math.max(0,dot(normal,half)),42);
 const broad=Math.pow(Math.max(0,dot(normal,half)),8);
 const edge=Math.pow(1-Math.abs(normal[2]),2);
 // Face direction changes the paper from soft silver to deep petrol blue.
 const pearl=!front;
 const base=pearl?[151,186,180]:[9,103,116];
 const color=base.map((c,k)=>{
  let value=c*(.48+.7*diffuse+.25*side)+[18,38,43][k]*edge;
  value+=(255-value)*(specular*.85+broad*.25);
  return Math.max(0,Math.min(255,Math.round(value)));
 });
 const projected=vertices.map(([x,y,z])=>[380+x*119,336+y*119]);
 polygons.push({depth:vertices.reduce((s,v)=>s+v[2],0)/4,color:'#'+color.map(c=>c.toString(16).padStart(2,'0')).join(''),points:projected.map(p=>p.map(n=>Number(n.toFixed(1))).join(',')).join(' ')});
}
polygons.sort((a,b)=>a.depth-b.depth);
const title='<title id="title">展开的纸页</title><desc id="description">一张连续扭转的蓝绿色纸页，正反面在光线中呈现银绿与孔雀蓝，象征不断展开的记录。</desc>';
const content='<defs><radialGradient id="ground"><stop stop-color="#315e62" stop-opacity=".22"/><stop offset="1" stop-color="#315e62" stop-opacity="0"/></radialGradient></defs><ellipse cx="385" cy="589" rx="240" ry="40" fill="url(#ground)"/>'+polygons.map(p=>'<path d="M'+p.points.replaceAll(' ','L')+'Z" fill="'+p.color+'" stroke="'+p.color+'"/>').join('');
const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 680" role="img" aria-labelledby="title description" stroke-width=".5" stroke-linejoin="round">'+title+content+'</svg>';
fs.writeFileSync(path.resolve('source/img/fold.svg'),svg);
console.log(JSON.stringify({asset:'source/img/fold.svg',bytes:Buffer.byteLength(svg)}));
