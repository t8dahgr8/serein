import * as T from 'three';
import { ParametricGeometry } from 'three/examples/jsm/geometries/ParametricGeometry.js';
export function ribbonGeometry(seed=1){
 return new ParametricGeometry((u,v,p)=>{
  const t=u*Math.PI*2,a=v*Math.PI*2,tw=t*(1+seed%3),r=1.12+.18*Math.cos(t*3+seed);
  const center=new T.Vector3(r*Math.cos(t),.48*Math.sin(t*2+seed*.3),r*Math.sin(t));
  const width=.39+.12*Math.sin(t*3); const outward=new T.Vector3(Math.cos(t),0,Math.sin(t));
  const up=new T.Vector3(0,1,0); p.copy(center).addScaledVector(outward,Math.cos(a)*width*Math.cos(tw)-Math.sin(a)*.055*Math.sin(tw)).addScaledVector(up,Math.cos(a)*width*Math.sin(tw)+Math.sin(a)*.055*Math.cos(tw));
 },200,20);
}
export function vesselGeometry(seed=1){
 return new ParametricGeometry((u,v,p)=>{
  const a=u*Math.PI*2; let t:number,inner:boolean;
  if(v<.48){t=v/.48;inner=false;}else if(v<.52){t=1;inner=false;}else {t=1-(v-.52)/.48;inner=true;}
  let r=.66+.16*Math.sin(t*Math.PI*(1.2+seed*.05)+seed*.35)+.07*Math.cos(a*(20+seed*2)+t*(seed%3));
  if(inner)r-=.065;
  if(v>=.48&&v<.52)r-=(v-.48)/.04*.065;
  if(t<.02) r*=Math.max(.08,t/.02);
  p.set(r*Math.cos(a),t*2.5-1.25,r*Math.sin(a));
 },180,100);
}
export function archGeometry(seed=1){
 const s=new T.Shape(),r=1.05+seed*.015,ir=r-.17;
 s.moveTo(-r,-1.2);s.lineTo(-r,.2);s.absarc(0,.2,r,Math.PI,0,true);s.lineTo(r,-1.2);s.lineTo(ir,-1.2);s.lineTo(ir,.2);s.absarc(0,.2,ir,0,Math.PI,false);s.lineTo(-ir,-1.2);s.closePath();
 const g=new T.ExtrudeGeometry(s,{depth:.055,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.015,bevelThickness:.015,curveSegments:40});g.center();return g;
}
export function petalGeometry(seed=1){
 return new ParametricGeometry((u,v,p)=>{
  const width=Math.sin(v*Math.PI)*(.68+seed*.012);
  p.set((u-.5)*width*2, v*2.5, .18*Math.sin(v*Math.PI*.7)+.045*Math.cos(u*Math.PI*18)*Math.sin(v*Math.PI)+.11*Math.pow((u-.5)*2,2));
 },50,65);
}
export function contourGeometry(layer:number,seed:number){
 const s=new T.Shape(),r=2.1-layer*.045;
 for(let i=0;i<=120;i++){const a=i/120*Math.PI*2;const rad=r*(1+.12*Math.sin(a*3+seed)+.075*Math.sin(a*7+layer*.06)+.04*Math.cos(a*11)); const x=rad*Math.cos(a),y=rad*Math.sin(a)*.8;i===0?s.moveTo(x,y):s.lineTo(x,y);}
 const g=new T.ExtrudeGeometry(s,{depth:.035,bevelEnabled:true,bevelSize:.025,bevelThickness:.012,bevelSegments:1,curveSegments:30});g.rotateX(-Math.PI/2);return g;
}
export function branchGeometries(seed:number){
 const result:T.BufferGeometry[]=[];
 const branch=(a:T.Vector3,dir:T.Vector3,len:number,r:number,depth:number,index:number)=>{
  const end=a.clone().addScaledVector(dir,len),mid=a.clone().lerp(end,.5).add(new T.Vector3(Math.sin(index+seed)*.13,.08,Math.cos(index*2)*.1));
  const curve=new T.CatmullRomCurve3([a,mid,end]);const geo=new T.TubeGeometry(curve,20,r,10,false);const positions=geo.getAttribute('position');
  for(let j=0;j<=20;j++){const center=curve.getPointAt(j/20);for(let k=0;k<=10;k++){const idx=j*11+k;const vertex=new T.Vector3().fromBufferAttribute(positions,idx).sub(center).multiplyScalar(1-j/20*.55).add(center);positions.setXYZ(idx,vertex.x,vertex.y,vertex.z)}}geo.computeVertexNormals();result.push(geo);
  if(depth>0)for(let k=0;k<3;k++){const angle=k*2.094+index*.7+seed*.15;branch(end,new T.Vector3(Math.cos(angle)*.65,.65+Math.sin(index)*.1,Math.sin(angle)*.65).normalize(),len*.64,r*.59,depth-1,index*3+k+1);}
 };
 branch(new T.Vector3(0,-1.5,0),new T.Vector3(0,1,0),1.25,.11,3,1);return result;
}
export function branchTips(seed:number){const tips:T.Vector3[]=[];const walk=(a:T.Vector3,dir:T.Vector3,len:number,depth:number,index:number)=>{const end=a.clone().addScaledVector(dir,len);if(!depth){tips.push(end);return}for(let k=0;k<3;k++){const angle=k*2.094+index*.7+seed*.15;walk(end,new T.Vector3(Math.cos(angle)*.65,.65+Math.sin(index)*.1,Math.sin(angle)*.65).normalize(),len*.64,depth-1,index*3+k+1)}};walk(new T.Vector3(0,-1.5,0),new T.Vector3(0,1,0),1.25,3,1);return tips;}
