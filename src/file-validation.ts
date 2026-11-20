import {unzipSync,strFromU8} from 'fflate';
export const FILE_LIMIT=10*1024*1024;
export function inspectFile(name:string,buffer:ArrayBuffer):{format:'stl'|'3mf',triangles?:number}{
 const ext=name.split('.').pop()?.toLowerCase();if(ext!=='stl'&&ext!=='3mf')throw Error('Choose an STL or 3MF file.');
 if(buffer.byteLength===0)throw Error('This file is empty.');if(buffer.byteLength>FILE_LIMIT)throw Error('The file is larger than 10 MB. Please export a smaller mesh.');
 if(ext==='stl'){
  const dv=new DataView(buffer);if(buffer.byteLength>=84){const n=dv.getUint32(80,true);if(n>0&&84+n*50===buffer.byteLength){if(n>180000)throw Error('This mesh exceeds 180,000 triangles. Please simplify it.');for(let i=0;i<n;i++)for(let j=0;j<12;j++)if(!Number.isFinite(dv.getFloat32(84+i*50+j*4,true)))throw Error('The mesh contains invalid coordinates.');return{format:'stl',triangles:n};}}
  const text=new TextDecoder().decode(buffer);if(!/^\s*solid\b/i.test(text)||!/endsolid/i.test(text))throw Error('This is not a readable STL mesh.');
  const matches=[...text.matchAll(/vertex\s+([^\s]+)\s+([^\s]+)\s+([^\s]+)/gi)];if(matches.length<3||matches.length%3||matches.length>540000)throw Error('The STL mesh has missing or excessive geometry.');if(matches.some(m=>m.slice(1).some(v=>!Number.isFinite(Number(v)))))throw Error('The mesh contains invalid coordinates.');return{format:'stl',triangles:matches.length/3};
 }
 const data=new Uint8Array(buffer),dv=new DataView(buffer);if(dv.byteLength<22||dv.getUint32(0,true)!==0x04034b50)throw Error('This 3MF file is not a valid model archive.');
 let eocd=-1;for(let i=data.length-22;i>=Math.max(0,data.length-65557);i--)if(dv.getUint32(i,true)===0x06054b50){eocd=i;break;}if(eocd<0)throw Error('The 3MF archive is incomplete.');
 const entries=dv.getUint16(eocd+10,true);let pos=dv.getUint32(eocd+16,true),expanded=0;if(entries>200)throw Error('This archive contains too many parts.');
 for(let i=0;i<entries;i++){if(pos+46>data.length||dv.getUint32(pos,true)!==0x02014b50)throw Error('The 3MF archive is malformed.');expanded+=dv.getUint32(pos+24,true);if(expanded>40*1024*1024)throw Error('The expanded model exceeds the 40 MB safety limit.');pos+=46+dv.getUint16(pos+28,true)+dv.getUint16(pos+30,true)+dv.getUint16(pos+32,true);}
 let files:ReturnType<typeof unzipSync>;try{files=unzipSync(data,{filter:f=>f.name.toLowerCase().endsWith('.model')})}catch{throw Error('The 3MF archive could not be read.')}
 const modelNames=Object.keys(files);if(!modelNames.length)throw Error('No geometry was found inside this 3MF file.');let triangles=0;
 for(const key of modelNames){const xml=strFromU8(files[key]);if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('External XML definitions are not supported.');if(!/<(?:\w+:)?model\b/.test(xml))throw Error('The model XML is invalid.');triangles+=(xml.match(/<(?:\w+:)?triangle\s/g)||[]).length;}
 if(triangles<1||triangles>180000)throw Error('The 3MF must contain between 1 and 180,000 triangles.');return{format:'3mf',triangles};
}
