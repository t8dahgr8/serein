import * as T from 'three';
import art from './celestial-panel.json';
import {batchScenery, extrude, flutedProfile, group, lightPool, part, printFinish, seeded, starGeometry, surface, unlit} from './seasonalModels';

function archivolt(outer: number, inner: number, spring: number, depth: number) {
  const shape = new T.Shape();
  shape.moveTo(-outer,0); shape.lineTo(-outer,spring);
  shape.absarc(0,spring,outer,Math.PI,0,true);
  shape.lineTo(outer,0); shape.lineTo(inner,0); shape.lineTo(inner,spring);
  shape.absarc(0,spring,inner,0,Math.PI,false);
  shape.lineTo(-inner,0); shape.closePath();
  return extrude(shape,depth,.025);
}

function crescent() {
  const shape=new T.Shape();
  shape.moveTo(.73,1.12);
  shape.bezierCurveTo(-.54,1.74,-1.67,.80,-1.57,-.34);
  shape.bezierCurveTo(-1.44,-1.71,.07,-2.08,1.10,-1.05);
  shape.bezierCurveTo(1.34,-.80,1.48,-.40,1.45,-.12);
  shape.bezierCurveTo(.9,-1.15,-.28,-1.24,-.88,-.54);
  shape.bezierCurveTo(-1.58,.36,-.47,1.48,.73,1.12);
  return extrude(shape,.35,.07);
}

export function buildCelestialHall() {
  const world=new T.Group(), random=seeded(1318);
  const box=new T.BoxGeometry(), disc=new T.CylinderGeometry(1,1,1,96);
  const bead=new T.SphereGeometry(1,16,12), plane=new T.PlaneGeometry();
  const wire=new T.TorusGeometry(1,.011,8,144), ring=new T.TorusGeometry(1,.034,12,160);
  const star=starGeometry(4,.19,.04);
  const basalt=surface('#39334d',.37,.24), obsidian=surface('#272a41',.35,.22);
  const amethyst=surface('#63567f',.42,.20), silver=surface('#a8a0b8',.3,.45);
  const brass=surface('#b09b71',.38,.42), jade=surface('#347a7c',.36,.26);
  const opal=surface('#c5c4da',.4,.13,'#797594');
  for(const material of [opal,basalt,obsidian,jade,amethyst])printFinish(material,.032);
  const starlight=unlit('#f5dfbc'), glacial=unlit('#9bd4d9');
  const wash=lightPool('#5d91bf',.26), violetWash=lightPool('#b076c2',.21);
  const arch=archivolt(3.1,2.70,2.9,.62);
  const fillet=archivolt(2.84,2.80,2.90,.05);
  const shaft=flutedProfile([[.99,0],[1,.05],[.83,.11],[.76,.89],[.89,.99],[.9,1]],18,.075);

  function pedestal(parent:T.Group,r:number,h:number) {
    part(parent,disc,basalt,[0,h*.19,0],[r*1.12,h*.38,r*1.12]);
    part(parent,disc,obsidian,[0,h*.60,0],[r,h*.48,r]);
    part(parent,disc,silver,[0,h*.86,0],[r*.99,h*.055,r*.99]);
    part(parent,disc,basalt,[0,h*.95,0],[r*1.02,h*.10,r*1.02]);
  }

  // A processional walk, with shallow steps and water on both sides.
  for(let i=0;i<29;i++){
    const z=15-i*1.91, radius=1.82+Math.max(0,Math.cos(i*.63))*.32;
    part(world,box,i%4===0?basalt:obsidian,[0,-.08,z],[radius*2,.32,1.885]);
    for(const side of [-1,1])part(world,box,brass,[side*(radius-.1),.081,z],[.018,.012,1.885]);
    if(i%3===1){
      part(world,star,brass,[0,.092,z],.135,[-Math.PI/2,0,0]);
      for(const side of [-1,1])part(world,box,silver,[side*.66,.083,z],[.75,.013,.012]);
    }
  }

  // Arcades run along the banks. One passes alongside the columns, then
  // emerges into an open observatory instead of repeatedly crossing gates.
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const arcade=group(world,[side*5.0,-.32,9-i*6.18],Math.PI/2);
      part(arcade,arch,i%2?amethyst:basalt);
      for(const face of [-1,1])part(arcade,fillet,silver,[0,0,face*.35]);
      const x=-2.93;
      part(arcade,box,obsidian,[x,.22,0],[.76,.44,.94]);
      part(arcade,shaft,basalt,[x,.44,0],[.33,2.18,.38]);
      part(arcade,box,silver,[x,2.77,0],[.68,.09,.84]);
    }
  }

  // The fluted moon rests inside its open crescent, as in the Eclipse study.
  const eclipse=group(world,[3.18,.06,2.15],-.36,1.17);
  pedestal(eclipse,1.7,.46);
  part(eclipse,crescent(),obsidian,[0,2.20,0],1.03);
  const moonProfile: [number,number][]=[];
  for(let i=0;i<=40;i++){
    const a=i*Math.PI/40;moonProfile.push([Math.max(.002,Math.sin(a)),-Math.cos(a)]);
  }
  const flutedMoon=flutedProfile(moonProfile,26,.042,2.7);
  part(eclipse,flutedMoon,opal,[.08,2.04,.20],.96);
  part(eclipse,plane,wash,[0,1.92,-.12],[3.95,3.95,1]);
  part(eclipse,wire,brass,[0,.48,0],1.54,[Math.PI/2,0,0]);

  const armillary=group(world,[-3.72,-.28,-13.6],.24);
  pedestal(armillary,2.05,.77);
  part(armillary,shaft,amethyst,[0,.76,0],[.32,1.32,.32]);
  const orbit=group(armillary,[0,3.67,0]);
  for(const [r,rx,ry,rz] of [[2.21,.08,.25,-.38],[1.95,1.16,.13,-.55],[1.72,.31,1.24,.49],[1.49,-.71,.12,.51]]){
    part(orbit,ring,r>1.9?brass:silver,[0,0,0],r,[rx,ry,rz]);
  }
  part(orbit,flutedMoon,jade,[0,0,0],.65);
  part(orbit,bead,opal,[1.54,1.10,.20],.19);
  part(orbit,bead,amethyst,[-1.22,-.93,.50],.28);
  for(let i=0;i<60;i++){
    const a=i*Math.PI/30;
    part(armillary,box,i%5?brass:starlight,[Math.sin(a)*1.83,.785,Math.cos(a)*1.83],[.018,.016,i%5?.09:.19],[0,a,0]);
  }

  // The actual CAD contours from the Celestial 180 prototype are enlarged
  // together, including the moon profile, individual panes and raised ribs.
  const sanctuary=group(world,[.36,0,-34],-.06);
  pedestal(sanctuary,4.35,.53);
  const panel=group(sanctuary,[0,4.26,0]);
  const panelRadius=3.6;
  const backlight=lightPool('#6da6ab',.49);
  part(panel,plane,backlight,[0,0,-.4],[12,12,1]);
  part(panel,disc,obsidian,[0,0,-.14],[panelRadius*1.07,.24,panelRadius*1.07],[Math.PI/2,0,0]);
  for(const pane of art){
    const loops=pane.loops.map(points=>points.map(([x,y])=>new T.Vector2(x*panelRadius/75.9,y*panelRadius/75.9)));
    loops.sort((a,b)=>Math.abs(T.ShapeUtils.area(b))-Math.abs(T.ShapeUtils.area(a)));
    const shape=new T.Shape(loops[0]);
    shape.holes=loops.slice(1).map(points=>new T.Path(points));
    const [r,g,b]=pane.color;
    const hue=new T.Color(`rgb(${r},${g},${b})`);
    const material=new T.MeshStandardMaterial({color:hue,emissive:hue,emissiveIntensity:pane.white?.22:.42,roughness:.36,metalness:.11});
    if(!pane.white){
      material.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec2 vPane;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPane=position.xy;');
        shader.fragmentShader='varying vec2 vPane;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          float radius=length(vPane)/3.6;
          float ridge=sin(vPane.y*152.)*(1.-smoothstep(.16,1.,fwidth(vPane.y)*45.));
          float transmitted=.76+.94*exp(-2.7*length(vPane-vec2(-.75,.9)))+.29*pow(radius,4.);
          diffuseColor.rgb*=.69+.21*transmitted+.045*ridge;
          totalEmissiveRadiance*=transmitted+.055*ridge;`);
      };
    }
    part(panel,extrude(shape,pane.white?.13:.07),material,[0,0,pane.white?.12:.065]);
  }
  part(panel,ring,opal,[0,0,.12],panelRadius*1.014);
  part(panel,wire,brass,[0,0,.08],panelRadius*1.09);
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24;
    part(panel,box,i%4?brass:opal,[Math.cos(a)*3.88,Math.sin(a)*3.88,.10],[i%4?.08:.19,.027,.032],[0,0,a]);
  }
  part(sanctuary,plane,violetWash,[0,.535,0],[8.5,8.5,1],[-Math.PI/2,0,0]);

  // A distant, half-submerged colonnade breaks the waterline into depth planes.
  const farArch=archivolt(2.28,1.99,1.56,.42);
  const farStone=surface('#49455f',.8);
  for(let i=0;i<25;i++){
    const a=(-82+i*6.8)*Math.PI/180, x=Math.sin(a)*42, z=-19-Math.cos(a)*39;
    part(world,farArch,farStone,[x,-.62,z],1,[0,-a,0]);
  }

  // Lit slits in the observatory towers echo the printed desk lamp.
  for(const [x,z,size] of [[6,-21,1.05],[-8,-28,.82],[9.4,-38,.88],[-10,-44,.63]]){
    const tower=group(world,[x,-.33,z],Math.PI/8,size);
    pedestal(tower,1.56,.50);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      part(tower,shaft,i%2?amethyst:basalt,[Math.sin(a)*1.12,.51,Math.cos(a)*1.12],[.128,3.55,.128]);
    }
    part(tower,disc,jade,[0,2.1,0],[.82,2.91,.82]);
    part(tower,disc,basalt,[0,4.13,0],[1.36,.29,1.36]);
    part(tower,bead,basalt,[0,4.22,0],[1.3,.96,1.3]);
    part(tower,ring,brass,[0,4.26,0],1.30,[Math.PI/2,0,0]);
    part(tower,star,starlight,[0,5.42,0],.22);
  }

  for(let i=0;i<17;i++){
    const z=8-i*2.43,side=i%2?1:-1,x=side*(2.34+random()*.23);
    part(world,disc,basalt,[x,.06,z],[.13,.63,.13]);
    part(world,ring,brass,[x,.41,z],.145,[Math.PI/2,0,0]);
    part(world,bead,i%3===0?starlight:glacial,[x,.42,z],[.113,.058,.113]);
  }
  // A few distant, large constellations retain their shape against the field of fine stars.
  const constellationLine=surface('#9286ad',.53,0,'#514765');
  for(const [cx,cy,cz] of [[-18,9,-42],[18,11,-45],[-24,13,-27]]){
    let last:T.Vector3|undefined;
    for(let j=0;j<7;j++){
      const point=new T.Vector3(cx+j*.97,cy+.68*Math.sin(j*1.43)+random()*.62,cz-j*.35);
      part(world,bead,starlight,[point.x,point.y,point.z],j%3?.047:.081);
      if(last){
        const path=new T.LineCurve3(last,point);
        part(world,new T.TubeGeometry(path,1,.014,5,false),constellationLine);
      }
      last=point;
    }
  }
  const eclipseSky=group(world,[-12.5,15.8,-58]);
  part(eclipseSky,plane,lightPool('#adafd9',.50),[0,0,-.15],[11.2,11.2,1]);
  part(eclipseSky,bead,new T.MeshBasicMaterial({color:'#222132',fog:false}),[0,0,0],[2.5,2.5,.20]);
  part(eclipseSky,wire,new T.MeshBasicMaterial({color:'#deddfa',fog:false}),[0,0,.015],2.50);
  return batchScenery(world);
}
