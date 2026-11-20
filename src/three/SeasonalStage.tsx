'use client';
import {Component, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode} from 'react';
import {Canvas, useFrame, useThree} from '@react-three/fiber';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as T from 'three';
import {buildSnowVillage} from './SnowVillage';
import {buildCelestialHall} from './CelestialHall';
import {disposeScenery, seeded, type XYZ} from './seasonalModels';
import type {Season} from '../seasonalData';

type Props = {
  season: Season;
  progress: number;
  paused: boolean;
  visible: boolean;
  onReady: (ready: boolean) => void;
  onUnavailable: () => void;
};

function path(points: XYZ[]) {
  return new T.CatmullRomCurve3(points.map(point => new T.Vector3(...point)),false,'centripetal');
}

const paths = {
  christmas: {
    eye: path([[-.9,2.4,13.2],[.08,1.73,7.6],[-.58,1.63,1.1],[.56,1.76,-5.1],[.39,1.86,-11.5],[-1.30,2.10,-16.4],[-2.60,2.8,-20.2]]),
    aim: path([[.6,1.95,-1],[1.27,1.64,.1],[-1.15,1.68,-6.9],[1.45,2.1,-13.7],[.70,2.5,-20],[.38,3.45,-27.5],[.20,4.12,-29]])
  },
  midnight: {
    eye: path([[-1.14,2.45,13.6],[-.71,1.92,9.25],[-.38,1.83,2.85],[.22,1.96,-4.5],[-.47,2.12,-11.4],[-.69,2.36,-18.4],[.1,2.90,-24.6]]),
    aim: path([[1.48,2.55,-.8],[2.74,2.40,1.46],[1.77,2.35,-1.05],[-2.42,2.63,-13.6],[-2.13,2.70,-19],[.14,3.66,-31],[.36,4.12,-34]])
  }
};

function Scenery({season}:{season:Season}) {
  const model=useMemo(()=>season==='christmas'?buildSnowVillage():buildCelestialHall(),[season]);
  useEffect(()=>()=>disposeScenery(model),[model]);
  return <primitive object={model}/>;
}

function FilamentLighting({winter}:{winter:boolean}){
  const {gl,scene}=useThree();
  useLayoutEffect(()=>{
    if(!gl.extensions.has('EXT_color_buffer_float'))return;
    const generator=new T.PMREMGenerator(gl),studio=new RoomEnvironment();
    const target=generator.fromScene(studio,.045,.1,100,{size:64});
    const previous=scene.environment,previousIntensity=scene.environmentIntensity;
    scene.environment=target.texture;scene.environmentIntensity=winter?.24:.39;
    studio.dispose();generator.dispose();
    return()=>{scene.environment=previous;scene.environmentIntensity=previousIntensity;target.dispose()};
  },[gl,scene,winter]);
  return null;
}

function Water() {
  const reflector=useMemo(()=>{
    const water=new Reflector(new T.PlaneGeometry(140,142),{
      color:0x242632,textureWidth:512,textureHeight:320,clipBias:.004,multisample:0,
      shader:{
        name:'ObservatoryWater',
        uniforms:{color:{value:new T.Color()},tDiffuse:{value:null},textureMatrix:{value:new T.Matrix4()}},
        vertexShader:`uniform mat4 textureMatrix;varying vec4 mirrorUV;varying vec3 worldPoint;
          void main(){mirrorUV=textureMatrix*vec4(position,1.);worldPoint=(modelMatrix*vec4(position,1.)).xyz;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`uniform sampler2D tDiffuse;uniform vec3 color;varying vec4 mirrorUV;varying vec3 worldPoint;
          void main(){vec2 uv=mirrorUV.xy/mirrorUV.w;
            float range=length(cameraPosition.xz-worldPoint.xz);
            float ripple=sin(worldPoint.z*10.+sin(worldPoint.x*1.9))+.42*sin(worldPoint.z*18.-worldPoint.x*.67);
            uv.y+=.00065*ripple;
            vec3 reflection=texture2D(tDiffuse,uv).rgb;
            float grazing=1.-clamp((cameraPosition.y-worldPoint.y)/max(range,1.),0.,1.);
            vec3 water=color*.64+reflection*(.30+.25*grazing);
            water=mix(water,vec3(.034,.031,.067),smoothstep(20.,69.,range)*.97);
            gl_FragColor=vec4(water,1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`
      }
    });
    water.rotation.x=-Math.PI/2;
    water.position.set(0,-.31,-12);
    return water;
  },[]);
  useEffect(()=>()=>{reflector.geometry.dispose();reflector.dispose()},[reflector]);
  return <primitive object={reflector}/>;
}

function Sky({winter}:{winter:boolean}) {
  const uniforms=useMemo(()=>({
    zenith:{value:new T.Color(winter?'#485b7b':'#0c1027')},
    horizon:{value:new T.Color(winter?'#e6c4af':'#35324e')},
    nocturne:{value:winter?0:1}
  }),[winter]);
  return <mesh position={[0,0,-12]} renderOrder={-2}>
    <sphereGeometry args={[122,36,20]}/>
    <shaderMaterial uniforms={uniforms} side={T.BackSide} depthWrite={false}
      vertexShader={`varying vec3 direction;
        void main(){ direction=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`}
      fragmentShader={`varying vec3 direction; uniform vec3 zenith,horizon; uniform float nocturne;
        float hash(vec2 p){return fract(sin(dot(p,vec2(27.13,71.79)))*43758.54);}
        float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
        void main(){
          vec3 d=normalize(direction);
          float t=smoothstep(-.035,.59,d.y);
          vec3 tint=mix(horizon,zenith,t);
          float band=.22+.084*sin(d.x*5.+d.z*2.)+.024*sin(d.x*13.);
          float veil=exp(-17.*abs(d.y-band))*smoothstep(.01,.18,d.y);
          tint+=nocturne*veil*mix(vec3(.046,.009,.078),vec3(.006,.075,.069),smoothstep(-.65,.8,d.x));
          vec2 cloud=d.xz/max(.14,d.y+.19);
          float vapour=noise(cloud*2.3)*.62+noise(cloud*5.9)*.28+noise(cloud*13.9)*.1;
          tint=mix(tint,tint*1.26+vec3(.075,.044,.035),smoothstep(.45,.80,vapour)*smoothstep(.01,.19,d.y)*(1.-nocturne)*.63);
          gl_FragColor=vec4(tint,1.);
          #include <colorspace_fragment>
        }`}/>
  </mesh>;
}

function Particles({winter,paused}:{winter:boolean;paused:boolean}) {
  const material=useRef<T.ShaderMaterial>(null);
  const {positions,seeds}=useMemo(()=>{
    const random=seeded(winter?595:102);
    const count=winter?950:1450, positions=new Float32Array(count*3),seeds=new Float32Array(count);
    for(let i=0;i<count;i++){
      if(winter){
        positions.set([(random()-.5)*40,random()*15,16-random()*65],i*3);
      }else{
        const a=random()*Math.PI*2,up=.06+random()*.91,r=75+random()*20;
        const horizontal=Math.sqrt(1-up*up);
        positions.set([Math.cos(a)*horizontal*r,up*r,Math.sin(a)*horizontal*r-14],i*3);
      }
      seeds[i]=random();
    }
    return {positions,seeds};
  },[winter]);
  const uniforms=useMemo(()=>({uTime:{value:0},uHeight:{value:650},uWinter:{value:winter?1:0}}),[winter]);
  useFrame(({gl},dt)=>{
    if(!material.current)return;
    if(!paused)uniforms.uTime.value+=Math.min(dt,.1);
    uniforms.uHeight.value=gl.domElement.height;
  });
  return <points frustumCulled={false}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/><bufferAttribute attach="attributes-aSeed" args={[seeds,1]}/></bufferGeometry>
    <shaderMaterial ref={material} transparent depthWrite={false} uniforms={uniforms}
      vertexShader={`attribute float aSeed; uniform float uTime,uWinter,uHeight; varying float strength;
        void main(){
          vec3 p=position;
          if(uWinter>.5){
            p.y=mod(p.y-uTime*(.38+aSeed*.54),15.);
            p.x+=sin(uTime*.35+aSeed*24.)*.27;
          }
          vec4 mv=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=uWinter>.5?clamp((.009+.027*aSeed)*uHeight/max(1.,-mv.z),1.,7.):(.8+2.1*pow(aSeed,3.))*clamp(uHeight/750.,1.,1.7);
          strength=uWinter>.5?(.38+.49*aSeed)*smoothstep(.4,2.,-mv.z):.44+.51*aSeed;
        }`}
      fragmentShader={`varying float strength; uniform float uWinter;
        void main(){float r=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(.15,1.,r))*strength;if(a<.02)discard;
        gl_FragColor=vec4(mix(vec3(.8,.86,1.),vec3(1.,.98,.92),uWinter),a);}`}/>
  </points>;
}

function JourneyCamera({season,progress,paused,onReady}:Pick<Props,'season'|'progress'|'paused'|'onReady'>) {
  const {camera,size,gl,invalidate}=useThree();
  const distance=useRef(progress),frames=useRef(0);
  const aim=useMemo(()=>new T.Vector3(),[]);
  useLayoutEffect(()=>{
    if(camera instanceof T.PerspectiveCamera){
      camera.fov=size.width/size.height<.9?64:51;
      camera.updateProjectionMatrix();
    }
    invalidate();
  },[size,camera,invalidate]);
  useEffect(()=>{invalidate()},[progress,paused,invalidate]);
  useEffect(()=>{
    const canvas=gl.domElement;
    const lost=()=>{frames.current=0;onReady(false)};
    const restored=()=>{gl.shadowMap.needsUpdate=true;invalidate()};
    canvas.addEventListener('webglcontextlost',lost);
    canvas.addEventListener('webglcontextrestored',restored);
    return()=>{canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restored)};
  },[gl,onReady,invalidate]);
  useFrame((_,dt)=>{
    if(!frames.current)distance.current=progress;
    else if(!paused)distance.current=T.MathUtils.damp(distance.current,progress,12,Math.min(dt,.12));
    const route=paths[season], t=T.MathUtils.clamp(distance.current,0,1);
    route.eye.getPoint(t,camera.position);route.aim.getPoint(t,aim);
    const portrait=1-T.MathUtils.smoothstep(size.width/size.height,.48,1.02);
    const entrance=1-T.MathUtils.smoothstep(t,.13,.39);
    const finale=T.MathUtils.smoothstep(t,.58,1);
    camera.position.z+=portrait*(entrance*1.9+finale*(season==='midnight'?6.4:1.4));
    if(season==='midnight')aim.x+=portrait*entrance*1.6;
    camera.lookAt(aim);
    if(!paused&&Math.abs(progress-distance.current)>.0001)invalidate();
    if(frames.current<2){
      frames.current++;
      if(frames.current===2)onReady(true);
      else invalidate();
    }
  });
  return null;
}

class ArtworkFallback extends Component<{children:ReactNode;onFailure:()=>void},{failed:boolean}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(){this.props.onFailure()}
  render(){return this.state.failed?null:this.props.children}
}

export default function SeasonalStage({season,progress,paused,visible,onReady,onUnavailable}:Props) {
  const winter=season==='christmas';
  const target=useMemo(()=>{const obj=new T.Object3D();obj.position.set(0,0,-12);return obj},[]);
  return <ArtworkFallback onFailure={onUnavailable}>
    <Canvas dpr={[1,1.35]} frameloop={!visible?'never':paused||!winter?'demand':'always'}
      shadows={winter?{type:T.PCFShadowMap}:false} gl={{antialias:true,alpha:false,powerPreference:'high-performance'}}
      camera={{position:[0,2,13],fov:51,near:.10,far:175}}
      onCreated={({gl})=>{gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=winter?1.06:1.17;
        gl.shadowMap.autoUpdate=false;gl.shadowMap.needsUpdate=true;}}>
      <color attach="background" args={[winter?'#cdc2ba':'#201e36']}/>
      <fogExp2 attach="fog" args={[winter?'#b6b7c3':'#302e47',winter?.018:.014]}/>
      <Sky winter={winter}/>
      <FilamentLighting winter={winter}/>
      <hemisphereLight args={[winter?'#d5e4ff':'#d9deff',winter?'#a5a2b2':'#544265',winter?1.14:1.03]}/>
      <primitive object={target}/>
      <directionalLight position={winter?[-18,18,0]:[-10,17,8]} target={target}
        intensity={winter?2.24:2.85} color={winter?'#ffdbb6':'#d6d8ff'} castShadow={winter}
        shadow-mapSize={[1536,1536]} shadow-camera-near={.25} shadow-camera-far={85}
        shadow-camera-left={-26} shadow-camera-right={26} shadow-camera-top={29} shadow-camera-bottom={-29}
        shadow-bias={-.00035} shadow-normalBias={.025}/>
      <directionalLight position={[10,6,-28]} intensity={winter?.64:1.55} color={winter?'#c7def4':'#90cbc5'} target={target}/>
      <pointLight position={winter?[.2,2.4,-28]:[-3.6,4,-12]} color={winter?'#ffad42':'#bda1ff'} intensity={winter?31:36} distance={16}/>
      <Scenery season={season}/>
      {!winter&&<Water/>}
      <Particles winter={winter} paused={paused}/>
      <JourneyCamera season={season} progress={progress} paused={paused} onReady={onReady}/>
    </Canvas>
  </ArtworkFallback>;
}
