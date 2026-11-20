import * as T from 'three';
import {batchScenery, extrude, flutedProfile, group, lightPool, part, printFinish, seeded, starGeometry, surface, unlit, type XYZ} from './seasonalModels';

function cottageShape() {
  const shape = new T.Shape();
  shape.moveTo(-1.2,0); shape.lineTo(1.2,0); shape.lineTo(1.2,1.55);
  shape.lineTo(0,3.22); shape.lineTo(-1.2,1.55); shape.closePath();
  return extrude(shape, 2.45, .025);
}

function lancet() {
  const s = new T.Shape();
  s.moveTo(-.5,0); s.lineTo(.5,0); s.lineTo(.5,.52);
  s.quadraticCurveTo(.49,.78,0,1); s.quadraticCurveTo(-.49,.78,-.5,.52); s.closePath();
  return extrude(s, .075, .012);
}

export function buildSnowVillage() {
  const world = new T.Group(), random = seeded(727);
  const box = new T.BoxGeometry(), sphere = new T.SphereGeometry(1,16,12);
  const cylinder = new T.CylinderGeometry(1,1,1,24), plane = new T.PlaneGeometry();
  const house = cottageShape(), opening = lancet(), star = starGeometry(5,.43,.1);
  const wreath = new T.TorusGeometry(.37,.085,8,32);
  const firSkirt = flutedProfile([[.01,0],[.92,.005],[1,.045],[.88,.16],[.56,.43],[.28,.74],[.015,1]],11,.084,.9);
  const firSnow = flutedProfile([[.01,.015],[.95,0],[1,.045],[.9,.14],[.65,.35],[.32,.69],[.008,1.01]],11,.075,.9);
  const snowEdge=firSnow.getAttribute('position');
  for(let i=0;i<snowEdge.count;i++){
    const a=Math.atan2(snowEdge.getZ(i),snowEdge.getX(i)), y=snowEdge.getY(i);
    snowEdge.setY(i,y+Math.max(0,.22-y)*(.18*Math.sin(5*a)+.13*Math.cos(9*a)));
  }
  firSnow.computeVertexNormals();
  const lampShade = flutedProfile([[.02,0],[.94,.015],[1,.055],[.92,.12],[.73,.24],[.49,.41],[.24,.64],[.018,.92]],44,.045,.3);
  const ivory = surface('#f0d7b5'), butter = surface('#e5c194'), plaster = surface('#fde9ca');
  const snow = surface('#f7f4f2',.91), ice = surface('#d9dce7'), pine = surface('#174c35'), firTips = surface('#397052');
  const claret = surface('#ac2534',.48), ribbon = surface('#db3c39',.42);
  const wood = surface('#6b493c'), bronze = surface('#9e793e',.43,.30);
  const gold = surface('#edb85c',.38,.13,'#aa5a19'), glass = unlit('#ffce76');
  const frontGlow = lightPool('#ffa640',.31);
  const amberSnow = lightPool('#ffbb69',.25), shadow = lightPool('#666473',.31,false);
  const bulb = unlit('#fff0b8'), whiteStar = surface('#fbdbaa',.4,.26,'#80451b');
  for(const mat of [ivory,butter,plaster,pine,firTips,claret,ribbon,gold])printFinish(mat);
  const ground = new T.PlaneGeometry(165,160,156,150);
  ground.rotateX(-Math.PI/2);
  const terrain=ground.getAttribute('position');
  const tints:number[]=[],snowTint=new T.Color('#f3ebdf'),shadeTint=new T.Color('#bac9de');
  for(let i=0;i<terrain.count;i++){
    const x=terrain.getX(i),z=terrain.getZ(i)-16;
    const away=T.MathUtils.smoothstep(Math.abs(x),8,19);
    const rolls=1.7+.73*Math.sin(x*.37+z*.10)+.72*Math.cos(z*.28)+.49*Math.sin(x*.17-z*.32);
    terrain.setY(i,away*rolls);
    const edge=T.MathUtils.smoothstep(Math.abs(x-.5*Math.sin(z*.23)),1.3,5);
    const tint=snowTint.clone().lerp(shadeTint,.07+.32*edge+.12*(.5+.5*Math.sin(x*1.3+z*.4)));
    tints.push(tint.r,tint.g,tint.b);
  }
  ground.computeVertexNormals();ground.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  part(world,ground,new T.MeshStandardMaterial({vertexColors:true,roughness:.94}),[0,-.07,-16]);

  function patch(parent:T.Group, mat:T.Material, x:number,z:number, width:number,depth:number,y=-.048) {
    part(parent,plane,mat,[x,y,z],[width,depth,1],[-Math.PI/2,0,0]);
  }

  function pineTree(x:number,z:number,height:number,ornaments=false) {
    const tree=group(world,[x,-.055,z],random()*6.28,height);
    part(tree,cylinder,wood,[0,.21,0],[.06,.42,.06]);
    for(let level=0;level<4;level++){
      const r=.292-level*.048, base=.15+level*.18, tall=.39-level*.026;
      part(tree,firSkirt,level%2?firTips:pine,[0,base,0],[r,tall,r],[0,level*.47,0]);
      part(tree,firSnow,snow,[.004,base+tall*.145,0],[r*.94,tall*.88,r*.94],[0,level*.47,0]);
      if(ornaments && level<3) for(let j=0;j<5;j++){
        const a=j*Math.PI*.4+level*.42;
        part(tree,sphere,j%2?claret:gold,[Math.cos(a)*r*.88,base+.038,Math.sin(a)*r*.88],.026);
      }
    }
    patch(world,shadow,x,z,height*.65,height*.8);
  }

  function window(parent:T.Group, pos:XYZ, width:number,height:number, trim:T.Material) {
    const w=group(parent,pos);
    part(w,opening,trim,[0,-.055,0],[width*1.19,height*1.10,.9]);
    part(w,opening,glass,[0,0,.043],[width,height,.7]);
    part(w,box,trim,[0,height*.46,.082],[.034*width+.017,.91*height,.036]);
    part(w,box,trim,[0,height*.48,.085],[width*.98,.041,.04]);
    part(w,box,plaster,[0,-.012,.08],[width*1.25,.065,.17]);
    part(w,plane,frontGlow,[0,height*.46,.12],[width*1.9,height*1.54,1]);
  }

  function doorWreath(parent:T.Group,x:number,y:number,z:number,scale:number) {
    const decoration=group(parent,[x,y,z],0,scale);
    part(decoration,wreath,pine);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      part(decoration,sphere,i%2?firTips:pine,[.36*Math.cos(a),.36*Math.sin(a),.045],[.075,.126,.06],[0,0,a-.7]);
      if(i%3===0)part(decoration,sphere,ribbon,[.37*Math.cos(a),.37*Math.sin(a),.118],.052);
    }
    for(const side of [-1,1]){
      part(decoration,sphere,claret,[side*.115,-.32,.1],[.155,.079,.044],[0,0,side*.36]);
      part(decoration,box,ribbon,[side*.064,-.47,.105],[.07,.22,.028],[0,0,-side*.25]);
    }
  }

  function cottage(x:number,z:number,yaw:number,scale:number,variant:number) {
    const c=group(world,[x,0,z],yaw,scale);
    const trim=variant%2===0?pine:claret;
    part(c,house,[plaster,butter,ivory][variant%3]);
    part(c,box,ice,[0,.11,0],[2.56,.25,2.6]);
    // Overhanging snow caps sit above the painted fascia, exposing a fine line of colour.
    for(const side of [-1,1]){
      const slope=-side*.947;
      part(c,box,trim,[side*.67,2.34,0],[2.37,.15,2.9],[0,0,slope]);
      part(c,box,snow,[side*.68,2.435,0],[2.43,.16,3.04],[0,0,slope]);
      for(let n=0;n<8;n++) {
        part(c,sphere,snow,[side*1.395,1.51,-1.35+n*.386],[.13,.09+(n%3)*.018,.245]);
      }
    }
    part(c,box,variant%2?claret:ivory,[.72,2.72,-.64],[.36,.98,.45]);
    part(c,box,snow,[.72,3.215,-.64],[.46,.13,.54]);
    part(c,opening,ivory,[0,.12,1.29],[.78,1.25,.8]);
    part(c,opening,trim,[0,.14,1.343],[.64,1.13,.65]);
    for(let n=-2;n<=2;n++)part(c,box,wood,[n*.099,.52,1.376],[.009,.68,.012]);
    part(c,sphere,gold,[.21,.59,1.398],.037);
    doorWreath(c,0,.95,1.408,.43);
    for(const side of [-1,1]){
      window(c,[side*.785,.57,1.29],.40,.70,trim);
      const sideWall=group(c,[side*1.23,0,0],side*Math.PI/2);
      for(const along of [-.59,.57])window(sideWall,[along,.65,.008],.39,.68,ivory);
    }
    window(c,[0,1.83,1.29],.66,.95,ivory);
    // Fine rails and the cutwork in the gable read up close, at walking height.
    part(c,box,ivory,[0,1.57,1.265],[2.38,.058,.105]);
    part(c,star,bronze,[0,2.97,1.29],.104);
    for(const side of [-1,1]){
      part(c,box,ivory,[side*.66,2.36,1.50],[2.22,.048,.07],[0,0,-side*.947]);
      for(const dir of [-1,1]){
        const x=side*.785+dir*.282;
        part(c,box,trim,[x,.89,1.30],[.113,.66,.055]);
        for(let j=0;j<4;j++)part(c,box,wood,[x,.67+j*.113,1.338],[.097,.016,.022]);
      }
      for(let i=0;i<3;i++){
        const x=side*(.31+i*.20);
        part(c,sphere,ivory,[x,2.85-Math.abs(x)*1.36,1.48],[.042,.065,.04]);
      }
    }
    for(let i=0;i<3;i++)part(c,box,ice,[0,.035+(2-i)*.045,1.5+i*.18],[.92+i*.15,.105,.38]);
    patch(c,amberSnow,0,2.15,3.15,2.65);
    patch(world,shadow,x,z,scale*4.2,scale*4.25);
    for(let n=0;n<5;n++){
      const a=n*Math.PI*.4+variant;
      part(c,sphere,snow,[Math.sin(a)*1.29,.03,Math.cos(a)*1.36],[.4,.16,.41]);
    }
    for(const side of [-1,1]){
      part(c,sphere,snow,[side*1.26,.015,.14],[.47,.22,1.58]);
      part(c,sphere,snow,[side*1.08,.025,1.46],[.48,.17,.47]);
    }
  }

  const lane=[
    [-4.9,6,.48,1.22],[5.0,3,-.54,1.15],[-4.3,-1,.4,.94],
    [4.65,-5,-.69,1.30],[-5.7,-8,.49,1.16],[5.85,-13,-.51,1.04],
    [-5.15,-16,.46,1.05],[6.5,-21,-.34,1.18],[-6.6,-24,.56,.99],
    [6.85,-31,-.59,.85],[-5.35,-34,.40,.93]
  ];
  lane.forEach(([x,z,yaw,size],i)=>cottage(x,z,yaw,size,i));
  for(let i=0;i<62;i++){
    const side=i%2?1:-1, z=13-random()*63;
    pineTree(side*(7.3+random()*13),z,2.1+random()*5.7);
  }
  for(const [x,z,h] of [[-3.05,8,3.8],[3.5,6.2,3.05],[-3.6,-4.7,3.75],[3.3,-11,3.55],[-3.8,-20.2,3.1],[4.1,-24.4,4.5]]){
    pineTree(x,z,h,true);
  }

  // Twin bent runners, cranberry slats and a braided pull rope at the first cottages.
  const sled=group(world,[2.0,0,2.6],-.62,1.18);
  const runnerCurve=new T.CatmullRomCurve3([new T.Vector3(0,.09,-.73),new T.Vector3(0,.075,.39),new T.Vector3(0,.105,.72),new T.Vector3(0,.29,.84),new T.Vector3(0,.34,.72)]);
  const runner=new T.TubeGeometry(runnerCurve,20,.033,7,false);
  for(const side of [-1,1]){
    part(sled,runner,bronze,[side*.29,0,0]);
    for(const z of [-.45,.43])part(sled,box,claret,[side*.29,.19,z],[.071,.24,.12]);
  }
  for(let i=-2;i<=2;i++)part(sled,box,ribbon,[i*.144,.335,0],[.122,.068,1.32]);
  const pull=new T.CatmullRomCurve3([new T.Vector3(-.30,.22,.68),new T.Vector3(-.27,.08,1.17),new T.Vector3(.09,.032,1.72),new T.Vector3(.28,.10,1.21),new T.Vector3(.3,.22,.68)]);
  part(sled,new T.TubeGeometry(pull,24,.018,6,false),ivory);

  // Two garlands above the lane; each bulb hangs from the same catenary as the greenery.
  for(const z of [4.8,-10.8]){
    const festoon=(x:number)=>4.48+.038*x*x;
    for(const side of [-1,1]){
      part(world,cylinder,pine,[side*4.1,2.55,z],[.085,5.1,.085]);
      part(world,sphere,bronze,[side*4.1,5.12,z],.13);
    }
    const points=Array.from({length:19},(_,i)=>{const x=(i-9)*.452;return new T.Vector3(x,festoon(x),z)});
    part(world,new T.TubeGeometry(new T.CatmullRomCurve3(points),32,.043,7,false),pine);
    for(let i=0;i<23;i++){
      const x=(i-11)*.36,y=festoon(x);
      for(const direction of [-1,1]){
        part(world,sphere,i%3?pine:firTips,[x+direction*.04,y-.018,z+.013],[.15,.041,.066],[0,.3*direction,.56*direction]);
      }
      part(world,sphere,i%3?bulb:ribbon,[x,y-.13,z+.025],i%3?.039:.094);
      if(i%6===2){
        part(world,cylinder,bronze,[x,y-.20,z+.01],[.009,.31,.009]);
        part(world,star,whiteStar,[x,y-.43,z+.01],.12);
      }
    }
  }

  for(let i=0;i<9;i++){
    const side=i%2?1:-1,z=8-i*4.3,x=side*(2.5+.36*Math.sin(i));
    const post=group(world,[x,0,z]);
    part(post,cylinder,pine,[0,.58,0],[.064,1.16,.064]);
    part(post,cylinder,bronze,[0,.07,0],[.12,.14,.12]);
    part(post,box,glass,[0,1.30,0],[.22,.32,.22]);
    for(const dx of [-.118,.118])for(const dz of [-.118,.118])part(post,box,bronze,[dx,1.3,dz],[.019,.35,.019]);
    part(post,box,pine,[0,1.49,0],[.34,.065,.34]);
    part(post,sphere,snow,[0,1.535,0],[.17,.052,.17]);
    patch(post,amberSnow,0,0,1.9,2.1);
  }

  // The lit pleats, red skirt and gold star are visible all the way up the street.
  const plaza=group(world,[.2,0,-29]);
  part(plaza,cylinder,ice,[0,.1,0],[3.75,.22,3.75]);
  part(plaza,cylinder,claret,[0,.26,0],[2.45,.17,2.45]);
  part(plaza,cylinder,gold,[0,.36,0],[2.32,.07,2.32]);
  const lanternBody=new T.CylinderGeometry(1.51,1.56,1.23,8,1,false,Math.PI/8);
  part(plaza,lanternBody,ivory,[0,.98,0]);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4, pane=group(plaza,[Math.sin(a)*1.43,.45,Math.cos(a)*1.43],a);
    window(pane,[0,0,.035],.82,1.09,bronze);
  }
  for(const [y,r,h] of [[.40,2.18,3.35],[1.86,1.72,3.05],[3.17,1.28,2.63],[4.25,.88,2.15]]){
    part(plaza,lampShade,gold,[0,y+1.0,0],[r,h,r]);
  }
  part(plaza,star,whiteStar,[0,7.52,0],.40,[0,.14,0]);
  patch(world,amberSnow,.2,-29,11,10,-.044);
  for(let i=0;i<7;i++){
    const a=i*Math.PI/4+.18;
    if(Math.cos(a)>.6)continue;
    pineTree(Math.sin(a)*4.65,-29+Math.cos(a)*4.65,2.15+random()*1.5,true);
  }
  // Footsteps lead from the small sled, then disappear into the village.
  for(let i=0;i<45;i++){
    const z=9-i*.65,x=.46*Math.sin(z*.28)+(i%2?.16:-.16);
    part(world,sphere,ice,[x,-.068,z],[.076,.014,.145],[0,(i%2?.18:-.20),0]);
  }
  for(let i=0;i<42;i++){
    const z=12-random()*48, side=i%2?1:-1;
    const x=side*(2.17+random()*1.26)+.34*Math.sin(z*.31);
    part(world,sphere,snow,[x,-.11,z],[.36+random()*.68,.19+random()*.17,.74+random()*.96],[0,random(),0]);
  }
  // Distant ridges overlap like layers of cut paper behind the evergreen canopy.
  for(let layer=0;layer<2;layer++){
    const verts:number[]=[],indices:number[]=[];
    for(let i=0;i<=120;i++){
      const x=i*1.1-66, h=5.2+layer*3.4+2.3*Math.sin(i*.145+layer*2)+1.4*Math.sin(i*.38)+random()*.95;
      verts.push(x,-2,-48-layer*10,x,h,-48-layer*10);
      if(i){const j=i*2;indices.push(j-2,j,j-1,j-1,j,j+1);}
    }
    const ridge=new T.BufferGeometry();
    ridge.setAttribute('position',new T.Float32BufferAttribute(verts,3));ridge.setIndex(indices);
    part(world,ridge,unlit(layer?'#9295a8':'#737f8f'));
  }
  return batchScenery(world);
}
