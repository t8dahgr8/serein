'use client';
import {useEffect,useRef,useState} from 'react';
import type {Brand} from './data';


export const pageLabels={collection:'Objects',commission:'Custom printing',studio:'Studio',materials:'Materials',process:'Process',contact:'Contact',explore:'Explore'};
const variedNav:Record<string,string[]>={veyra:['collection','commission','studio','contact'],serein:['explore','collection','studio','commission'],calcaire:['collection','studio','materials','contact'],orbe:['explore','collection','process','commission'],morrow:['explore','collection','commission','contact'],sylva:['collection','materials','studio','commission'],folio:['collection','process','studio','commission'],strata:['collection','process','materials','commission'],corolle:['collection','materials','studio','contact'],sonnet:['explore','collection','studio','commission']};

export function ThemePicker({active='serein'}:{active?:string}) {
 return <label className="theme-picker"><span>Themes</span><select aria-label="Collection theme" value={active} onChange={event=>{
   const theme=event.currentTarget.value;
   window.location.assign(theme==='serein'?'/serein':'/serein/'+theme);
 }}>{[['serein','Rosé'],['christmas','Christmas'],['midnight','Midnight']].map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
}

export function StudioHeader({brand:b,basePath='/'+b.id,theme,page,paused,toggleMotion}:{brand:Brand;basePath?:string;theme?:string;page:string;paused:boolean;toggleMotion:()=>void}){
 const [menu,setMenu]=useState(false);
 const menuButton=useRef<HTMLButtonElement>(null),menuPanel=useRef<HTMLDivElement>(null);
 useEffect(()=>setMenu(false),[page,basePath]);
 useEffect(()=>{if(!menu)return;const panel=menuPanel.current;const first=panel?.querySelector<HTMLAnchorElement>('a');first?.focus();const previous=document.body.style.overflow;document.body.style.overflow='hidden';const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){setMenu(false);menuButton.current?.focus()}if(e.key==='Tab'){const links=Array.from(panel?.querySelectorAll<HTMLElement>('a,button')||[]);const all=[menuButton.current!,...links];const index=all.indexOf(document.activeElement as HTMLElement);if(e.shiftKey&&index<=0){e.preventDefault();all[all.length-1]?.focus()}else if(!e.shiftKey&&index===all.length-1){e.preventDefault();all[0]?.focus()}}};window.addEventListener('keydown',key);return()=>{window.removeEventListener('keydown',key);document.body.style.overflow=previous}},[menu]);
 return <><a className="skip-link" href="#main">Skip to content</a><header className={menu?"brand-header menu-open":"brand-header"}><a className="wordmark" href={basePath}>{b.id==='serein'?<span className="gyeol-lockup"><span><span lang="ko">결</span> GYEOL</span><small>Grain · Texture</small></span>:b.name}{b.id==='corolle'&&<i>✳</i>}</a><nav className="desktop-nav" aria-label={`${theme || b.name} navigation`}>{variedNav[b.id].map(p=><a key={p} href={`${basePath}/${p}`} aria-current={p===page?'page':undefined}>{pageLabels[p as keyof typeof pageLabels]}</a>)}</nav><div className="header-tools">{b.id==='serein'&&<ThemePicker active={theme}/>}<button className="motion-toggle" aria-pressed={paused} onClick={toggleMotion} aria-label={paused?'Resume motion':'Pause motion'}>{paused?'▶':'Ⅱ'}</button><button ref={menuButton} className="menu-toggle" aria-expanded={menu} aria-controls="studio-menu" onClick={()=>setMenu(!menu)}>{menu?'Close':'Menu'}<span>{menu?'−':'+'}</span></button></div></header>
 {menu&&<div className="studio-menu" id="studio-menu" ref={menuPanel} role="dialog" aria-modal="true" aria-label="Studio navigation"><div className="menu-heading"><span className="eyebrow">{b.name} / Find your way</span><p>{b.tagline}</p></div><nav>{Object.entries(pageLabels).map(([p,label],i)=><a key={p} href={`${basePath}/${p}`} onClick={()=>setMenu(false)}><small>0{i+1}</small>{label}<span>↗</span></a>)}</nav><a className="back-atlas" href="/serein/">← Gyeol home</a></div>}</>;
}

export function StudioFooter({brand:b,basePath='/'+b.id}:{brand:Brand;basePath?:string}){
 return <footer className="brand-footer"><a href={basePath} className="footer-wordmark">{b.name}</a><div className="footer-links">{Object.entries(pageLabels).map(([p,label])=><a key={p} href={`${basePath}/${p}`}>{label}</a>)}</div><div className="footer-bottom"><a href="/serein/">← Gyeol home</a><span>ILLUSTRATIVE STUDIO / SAMPLE PRICING</span><span>© 2026 {b.name}</span></div></footer>;
}
