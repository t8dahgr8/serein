'use client';
import {useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
import * as T from 'three';
import {type Brand,materials,finishes,usd} from './data';
import {seasonalCollections,type Season,studyAsset} from './seasonalData';
import {inspectFile,FILE_LIMIT} from './file-validation';
import {saveBrief, type Brief} from './briefs';
const Scene=dynamic(()=>import('./three/Scene'),{ssr:false});
export default function Commission({brand:b,contact=false,paused=false,collection}:{brand:Brand,contact?:boolean,paused?:boolean,collection?:Season}){
 const collectionInfo=collection?seasonalCollections[collection]:undefined;
 const palette=collectionInfo?.palette||finishes;
 const [file,setFile]=useState<File|null>(null),[model,setModel]=useState<T.Object3D|null>(null),[fileInfo,setFileInfo]=useState(''),[fileError,setFileError]=useState(''),[busy,setBusy]=useState(false),[checking,setChecking]=useState(false),[error,setError]=useState(''),[receipt,setReceipt]=useState<Brief | null>(null),[mat,setMat]=useState('pla'),[finish,setFinish]=useState(palette[0].name),[quantity,setQuantity]=useState(1),[size,setSize]=useState(180),[objectName,setObjectName]=useState('');const errors=useRef<HTMLDivElement>(null),uploadToken=useRef(0),formRef=useRef<HTMLFormElement>(null);
 const saving = useRef(false);
 const study=collectionInfo?.studies.find(item=>item.name===objectName)||collectionInfo?.studies[0];
 useEffect(()=>{const query=new URLSearchParams(window.location.search);setObjectName(query.get('object')||'');const m=query.get('material'),f=query.get('finish'),s=Number(query.get('size'));if(materials.some(x=>x.id===m))setMat(m!);if(palette.some(x=>x.name===f))setFinish(f!);if(s>=10&&s<=400)setSize(s)},[palette]);
 useEffect(()=>()=>{model?.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose())}})},[model]);
 async function choose(f?:File){const token=++uploadToken.current;setFile(null);setModel(null);setFileInfo('');setFileError('');if(!f){setChecking(false);return}setChecking(true);try{if(f.size>FILE_LIMIT)throw Error('Maximum file size is 10 MB.');const buffer=await f.arrayBuffer();const info=inspectFile(f.name,buffer);let obj:T.Object3D;if(info.format==='stl'){const{STLLoader}=await import('three/examples/jsm/loaders/STLLoader.js');const g=new STLLoader().parse(buffer);obj=new T.Mesh(g,new T.MeshPhysicalMaterial({color:palette.find(x=>x.name===finish)?.hex||'#ded8c9',roughness:.4}));}else{const{ThreeMFLoader}=await import('three/examples/jsm/loaders/3MFLoader.js');obj=new ThreeMFLoader().parse(buffer);}
 const box=new T.Box3().setFromObject(obj),dims=new T.Vector3(),center=new T.Vector3();box.getSize(dims);box.getCenter(center);const max=Math.max(dims.x,dims.y,dims.z);if(!Number.isFinite(max)||max<=0)throw Error('The model has no measurable geometry.');const holder=new T.Group();obj.position.sub(center);holder.add(obj);holder.scale.setScalar(2.7/max);if(token!==uploadToken.current)return;setModel(holder);setFile(f);setSize(Math.max(10,Math.min(400,Math.round(max))));setFileInfo(`${info.triangles?.toLocaleString()} triangles · ${dims.x.toFixed(1)} × ${dims.y.toFixed(1)} × ${dims.z.toFixed(1)} model units. Confirm millimetres below.`);}catch(e){if(token===uploadToken.current)setFileError(e instanceof Error?e.message:'This model could not be read.')}finally{if(token===uploadToken.current)setChecking(false)}}
 useEffect(()=>{model?.traverse(o=>{if(o instanceof T.Mesh){const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>{if('color'in m)(m as T.MeshStandardMaterial).color.set(palette.find(f=>f.name===finish)!.hex)})}})},[finish,model]);
 async function submit(event: React.FormEvent<HTMLFormElement>) {
   event.preventDefault();
   if (saving.current) return;
   setError('');
   if (checking || fileError) {
     setError('Resolve the model upload before saving.');
     errors.current?.focus();
     return;
   }
   const fields = new FormData(event.currentTarget);
   const name = String(fields.get('name') ?? '').trim();
   const email = String(fields.get('email') ?? '').trim();
   const message = String(fields.get('message') ?? '').trim();
   if (name.length < 2 || message.length < 10 || !email) {
     setError('Enter your name, email, and a message of at least 10 characters.');
     errors.current?.focus();
     return;
   }
   saving.current = true;
   setBusy(true);
   try {
     const brief: Brief = {
       id: crypto.randomUUID(), created: new Date().toISOString(),
       kind: contact ? 'contact' : 'commission', name, email, message,
       configuration: { collection, object: objectName, material: mat, color: finish, quantity, size },
       fileName: file?.name,
     };
     await saveBrief(brief, file);
     setReceipt(brief);
   } catch {
     setError('This browser could not save your brief. Check available storage and try again.');
     window.setTimeout(() => errors.current?.focus(), 0);
   } finally {
     saving.current = false;
     setBusy(false);
   }
 }
 const sample=Math.round((28+size*.45)*materials.find(m=>m.id===mat)!.factor*quantity);
 if(receipt)return <section className="receipt"><span className="eyebrow">{b.name} / Request saved</span><h1>A beginning.</h1><p>Your {contact?'message':'commission brief'} is saved in this browser.</p><p className="receipt-note">Download a copy to share with your maker or keep on another device.</p><code>{receipt.id}</code><div className="button-row"><a className="pill" href="/serein/requests/">View saved briefs ↗</a><button className="text-button" onClick={()=>{setReceipt(null);setError('')}}>Start another request</button><button className="text-button" onClick={()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(receipt,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=`${b.id}-request-${receipt.id}.json`;a.click();window.setTimeout(()=>URL.revokeObjectURL(u),1000)}}>Download brief ↓</button></div></section>;
 return <section className={`commission-layout ${contact?'contact-layout':''}`}><div className="commission-intro"><span className="eyebrow">{b.name} / {contact?'A conversation':'Bespoke fabrication'}</span><h1>{contact?<>Let’s make<br/><em>something</em><br/>of it.</>:<>It starts<br/>with <em>an idea.</em></>}</h1><p>{contact?'A question, a collaboration, or the beginning of an object. Tell us what you have in mind.':'Bring a file or bring a thought. Explore its form, choose a material, and save a detailed brief.'}</p><div className="upload-view">{study&&!model?<img src={studyAsset(study.image)} alt={study.description}/>:<Scene brand={b} viewer uploaded={model} product={b.products.find(p=>p.name===objectName)||b.products[0]} color={palette.find(f=>f.name===finish)?.hex} material={mat} paused={paused}/>}<span className="viewer-caption">{model?'Your model · drag to inspect':study?study.name+' · '+collectionInfo?.name+' collection':'An object from the studio · drag to inspect'}</span></div></div><form ref={formRef} onSubmit={submit} className="request-form"><div className="form-step"><span className="eyebrow">01 / {contact?'Your details':'The object'}</span>{!contact&&<><label className="upload-zone" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();choose(e.dataTransfer.files[0])}}><span className="upload-icon">↥</span><strong>{checking?'Inspecting the geometry…':file?file.name:'Drop a model here'}</strong><span>or choose a file · STL / 3MF · up to 10 MB</span><input type="file" aria-label="Upload STL or 3MF model" accept=".stl,.3mf" onChange={e=>{const f=e.target.files?.[0];e.target.value='';choose(f)}}/></label>{fileError&&<p role="alert" className="form-error">{fileError} <button type="button" className="text-button" onClick={()=>choose()}>Remove file</button></p>}{fileInfo&&<p className="file-info" role="status">{fileInfo} <button type="button" className="text-button" onClick={()=>choose()}>Remove</button></p>}<p className="form-hint">A file is optional. Standard mesh geometry is previewed; textures, printer settings and build feasibility require review.</p>{objectName&&<p className="selected-object">Regarding: {objectName}</p>}</>}
 {contact&&<div className="field-pair"><label>Your name<input name="name" autoComplete="name" minLength={2} maxLength={120} required placeholder="Name"/></label><label>Email address<input name="email" type="email" autoComplete="email" maxLength={254} required placeholder="you@example.com"/></label></div>}</div>
 {!contact&&<div className="form-step"><span className="eyebrow">02 / Make it yours</span><div className="field-pair"><label>Material<select value={mat} onChange={e=>setMat(e.target.value)}>{materials.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label><label>Finish<select value={finish} onChange={e=>setFinish(e.target.value)}>{palette.map(f=><option key={f.name}>{f.name}</option>)}</select></label><label>Quantity<input type="number" min={1} max={500} step={1} value={quantity} onChange={e=>setQuantity(Number(e.target.value))} required/></label><label>Longest dimension (mm)<input type="number" min={10} max={400} step={1} value={size} onChange={e=>setSize(Number(e.target.value))} required/></label></div><p className="form-hint">{materials.find(m=>m.id===mat)?.detail}</p><div className="sample-estimate"><span>Illustrative estimate<br/><small>Not a production quote</small></span><strong>{usd(Number.isFinite(sample)?sample:0)}</strong></div></div>}
 <div className="form-step"><span className="eyebrow">{contact?'02 / Your message':'03 / The brief'}</span>{!contact&&<div className="field-pair"><label>Your name<input name="name" autoComplete="name" minLength={2} maxLength={120} required placeholder="Name"/></label><label>Email address<input name="email" type="email" autoComplete="email" maxLength={254} required placeholder="you@example.com"/></label></div>}<label>{contact?'What would you like to explore?':'Tell us about your idea'}<textarea name="message" minLength={10} maxLength={5000} required rows={4} placeholder={contact?'A thought, a question, a possibility…':'Purpose, dimensions, preferred finish, and any details that matter…'}/></label><label className="honey" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off"/></label><label className="consent"><input type="checkbox" required/>Save this brief and any attached model in this browser on this device.</label><p className="form-hint">Use this form to prepare a draft you can download and share.</p><div ref={errors} tabIndex={-1} role="alert" className="form-error">{error}</div><button className="pill" disabled={busy||checking} type="submit">{busy?'Saving your request…':contact?'Save message ↗':'Save commission brief ↗'}</button></div></form></section>
}
