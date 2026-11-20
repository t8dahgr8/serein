'use client';
import { useEffect,useMemo,useRef } from 'react';
import {useFrame} from '@react-three/fiber';
import {RoundedBox} from '@react-three/drei';
import * as T from 'three';
import type {Shape} from '../data';
import {ribbonGeometry,vesselGeometry,archGeometry,petalGeometry,contourGeometry,branchGeometries} from './geometry';
type Props={shape:Shape,seed?:number,color?:string,metal?:number,roughness?:number,progress?:number,wire?:boolean,animate?:boolean};
export default function ObjectModel({shape,seed=1,color='#ded8c9',metal=0,roughness,progress=0,wire=false,animate=false}:Props){
 const root=useRef<T.Group>(null);
 const geometries=useMemo(()=>{
  if(shape==='ribbon')return [ribbonGeometry(seed)]; if(shape==='vessel')return [vesselGeometry(seed)];if(shape==='arch')return [archGeometry(seed)];if(shape==='petal')return [petalGeometry(seed)];if(shape==='terrain')return Array.from({length:26},(_,i)=>contourGeometry(i,seed)); if(shape==='branch')return branchGeometries(seed);
  if(shape==='lattice') return Array.from({length:20},(_,i)=>{let pts:T.Vector3[]=[]; for(let j=0;j<=60;j++){let t=j/60,a=t*Math.PI*2*(i<10?1:-1)+i/10*Math.PI*2,r=.72+.12*Math.sin(t*Math.PI*2+seed);pts.push(new T.Vector3(Math.cos(a)*r,t*3-1.5,Math.sin(a)*r));}return new T.TubeGeometry(new T.CatmullRomCurve3(pts),70,.038,5,false);});
  return [];
 },[shape,seed]);
 useEffect(()=>()=>{geometries.forEach(g=>g.dispose())},[geometries]);
 const material=useMemo(()=>new T.MeshPhysicalMaterial({color,metalness:metal,roughness:roughness??(metal>.6?.23:.46),clearcoat:metal>.6?1:.25,clearcoatRoughness:.25,side:T.DoubleSide,wireframe:wire}),[color,metal,wire,roughness]);
 useEffect(()=>()=>material.dispose(),[material]);
 useFrame(({clock},dt)=>{if(!root.current)return; if(animate)root.current.rotation.y+=Math.min(dt,.05)*.1;
  if(shape==='wave')root.current.children.forEach((c,i)=>{c.scale.y= .75+Math.sin(i*.19+progress*5+(animate?clock.elapsedTime*.65:0))*.26;});
 });
 const mesh=(g:T.BufferGeometry,key:number,props:object={})=><mesh key={key} geometry={g} material={material} castShadow receiveShadow {...props}/>;
 if(shape==='ribbon'||shape==='vessel')return <group ref={root}>{mesh(geometries[0],0)}{shape==='ribbon'&&progress>.01&&[1,2,3].map((i)=>mesh(geometries[0],i,{scale:1+i*progress*.22,rotation:[i*progress*.3,0,i*progress*.4],position:[0,i*progress*.45,0]}))}</group>;
 if(shape==='arch')return <group ref={root}>{Array.from({length:18},(_,i)=>mesh(geometries[0],i,{position:[Math.sin(i*.09)*.3,0,(i-9)*(.095+progress*.11)],rotation:[0,(i-9)*(.024+progress*.03),0]}))}</group>;
 if(shape==='petal')return <group ref={root}>{Array.from({length:10},(_,i)=><group key={i} rotation={[0,i/10*Math.PI*2,0]}><group position={[0,-1.2,0]} rotation={[.18+progress*.9,0,0]}>{mesh(geometries[0],i,{position:[0,0,0]})}</group></group>)}</group>;
 if(shape==='branch')return <group ref={root} scale={.5+progress*.5}>{geometries.map((g,i)=>mesh(g,i))}</group>;
 if(shape==='terrain')return <group ref={root}>{geometries.map((g,i)=><mesh key={i} geometry={g} position={[Math.sin(i*.09)*.2,-.7+i*(.055+progress*.055),0]} castShadow receiveShadow><meshStandardMaterial color={new T.Color(color).lerp(new T.Color('#edd7ae'),i/40)} roughness={.8}/></mesh>)}</group>;
 if(shape==='lattice')return <group ref={root}>{geometries.map((g,i)=>mesh(g,i,{rotation:[0,progress*(i%2?.2:-.2),0]}))}{[0,1,2,3,4,5].map(i=><mesh key={i} position={[0,-1.5+i*.6,0]} rotation={[Math.PI/2,0,0]} material={material}><torusGeometry args={[.72+.12*Math.sin(i/5*Math.PI*2+seed),.04,8,80]}/></mesh>)}</group>;
 if(shape==='wave')return <group ref={root}>{Array.from({length:42},(_,i)=><group key={i} position={[(i-21)*.082,0,Math.sin(i*.17+seed)*.4]} rotation={[0,Math.sin(i*.1)*.18,0]}><RoundedBox args={[.045,1.4+Math.sin(i*.21+seed)*.9,.65]} radius={.02} smoothness={2} material={material} castShadow/></group>)}</group>;
 if(shape==='fold')return <group ref={root} position={[0,-.8,0]}>{Array.from({length:7},(_,i)=><group key={i} position={[(i-3)*.4,0,Math.sin(i)*.25]} rotation={[0,0,(i%2?1:-1)*progress*.3]}><RoundedBox args={[.07,1.1+(i%3)*.45,1.3]} position={[0,.7,0]} radius={.02} material={material} castShadow/><mesh position={[.18,1.3+(i%3)*.2,0]} rotation={[0,0,.65]} material={material} castShadow><boxGeometry args={[.55,.06,1.3]}/></mesh></group>)}</group>;
 return <group ref={root} position={[0,-.8,0]}><RoundedBox args={[2.6,.12,2]} radius={.035} position={[0,-.06,0]} material={material} receiveShadow/>{[-1,1].map((x,i)=><group key={x} position={[x*.85,0,0]}><RoundedBox args={[.12,1.5,1.8]} radius={.025} position={[0,.75,0]} material={material} castShadow/><RoundedBox args={[.9,.1,1.9]} radius={.02} position={[-x*.3,1.5,0]} rotation={[0,0,x*.13]} material={material} castShadow/></group>)}{[-1,0,1].map(i=><mesh key={i} material={material} position={[i*.6,.6,-.85]} castShadow><boxGeometry args={[.1,1.2,.1]}/></mesh>)}<RoundedBox args={[1.5,.1,1]} radius={.03} material={material} position={[0,.45,.1]} castShadow/><mesh rotation={[-Math.PI/2,0,0]} position={[0,.01,0]}><planeGeometry args={[1.5,1.5]}/><meshStandardMaterial color="#8d9f89"/></mesh></group>;
}
