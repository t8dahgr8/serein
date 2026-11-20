'use client';
import {useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {RoundedBox} from '@react-three/drei';
import * as T from 'three';
import type {Brand} from '../data';
import ObjectModel from './Objects';
type WorldProps={brand:Brand,progress:number,paused:boolean,onNavigate?:(s:string)=>void};
function Plinth({position=[0,-1.5,0],scale=[2.4,.5,2.4],color='#beb5a4'}:{position?:[number,number,number],scale?:[number,number,number],color?:string}){return <RoundedBox args={scale} radius={.035} smoothness={2} position={position} castShadow receiveShadow><meshStandardMaterial color={color} roughness={.72}/></RoundedBox>}
function Water({paused,color='#b4a8bd'}:{paused:boolean,color?:string}){const mat=useRef<T.ShaderMaterial>(null);const uniforms=useMemo(()=>({time:{value:0},base:{value:new T.Color(color)}}),[color]);useFrame((_,dt)=>{if(mat.current&&!paused)mat.current.uniforms.time.value+=Math.min(dt,.04)});return <mesh rotation={[-Math.PI/2,0,0]} position={[0,-1.5,0]}><planeGeometry args={[90,90,100,100]}/><shaderMaterial ref={mat} uniforms={uniforms} vertexShader={`varying vec2 vUv; varying float h; uniform float time; void main(){vUv=uv;vec3 p=position;h=sin(p.x*1.8+time*.5)*cos(p.y*1.3-time*.25)*.025;p.z+=h;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`} fragmentShader={`varying vec2 vUv;varying float h;uniform float time;uniform vec3 base;void main(){float wave=sin(vUv.y*550.+sin(vUv.x*180.+time)*2.+time);vec3 col=base+vec3(wave*.018+h*.7);col=mix(col,base,smoothstep(.1,.8,distance(vUv,vec2(.5))));gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}/></mesh>}
export function Worlds({brand:b,progress,paused}:WorldProps){const r=useRef<T.Group>(null);useFrame(({clock})=>{if(r.current&&!paused){r.current.position.y=.15+Math.sin(clock.elapsedTime*.4)*.18;r.current.rotation.y=clock.elapsedTime*.06}});return <><Water paused={paused}/><group position={[-2.8,.3,-3]} scale={[1.5,2.1,1]} rotation={[0,.3,0]}><ObjectModel shape="arch" color="#e5c7b7" seed={2} progress={progress*.35}/></group><group position={[3.2,-.2,-4]} scale={[1,1.6,1]} rotation={[0,-.4,0]}><ObjectModel shape="arch" color="#dfb8bd" seed={4}/></group><Plinth position={[1.2,-1.2,0]} scale={[2.6,.6,2.6]} color="#d5bac8"/><group ref={r} position={[1.2,.15,0]} scale={1.05}><ObjectModel shape="petal" color={b.objectColor} seed={3} metal={.15} progress={progress*.6}/></group>{[0,1,2,3,4].map(i=><Plinth key={i} position={[-4+i*.65,-1.35+i*.12,-.4]} scale={[.6,.1,1.5]} color="#ead8cd"/>)}</>}
