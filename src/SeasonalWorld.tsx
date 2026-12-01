'use client';
import {useCallback, useEffect, useRef, useState} from 'react';
import dynamic from 'next/dynamic';
import {brands} from './data';
import Commission from './Commission';
import {StudioHeader, StudioFooter} from './StudioChrome';
import {Studio, Materials, Process} from './StudioPages';
import {seasonalCollections, studyAsset, type Season} from './seasonalData';
import SereinMusic from './SereinMusic';

const Stage=dynamic(()=>import('./three/SeasonalStage'),{ssr:false});
const serein=brands.find(brand=>brand.id==='serein')!;

function ease(start:number,end:number,value:number) {
  const t=Math.max(0,Math.min(1,(value-start)/(end-start)));
  return t*t*(3-2*t);
}

function WorldJourney({season,paused}:{season:Season;paused:boolean}) {
  const collection=seasonalCollections[season];
  const section=useRef<HTMLElement>(null), sticky=useRef<HTMLDivElement>(null);
  const [progress,setProgress]=useState(0), [ready,setReady]=useState(false), [visible,setVisible]=useState(true);
  const [unavailable,setUnavailable]=useState(false);
  const noRenderer=useCallback(()=>{setReady(false);setUnavailable(true)},[]);
  const frozen=useRef(0);
  useEffect(()=>{
    const el=section.current, viewport=sticky.current;
    const marker=el?.querySelector<HTMLElement>('.season-entry-marker');
    if(!el||!viewport||!marker)return;
    let frame=0, inView=true;
    const measure=()=>{
      frame=0;
      const depth=Math.max(1,marker.offsetHeight);
      setProgress(Math.min(1,Math.max(0,-el.getBoundingClientRect().top/depth)));
    };
    const scroll=()=>{if(!frame)frame=requestAnimationFrame(measure)};
    const visibility=()=>setVisible(inView&&!document.hidden);
    const observer=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;visibility()});
    const resize=new ResizeObserver(scroll);
    observer.observe(el); resize.observe(el);resize.observe(viewport);
    window.addEventListener('scroll',scroll,{passive:true});
    document.addEventListener('visibilitychange',visibility);
    measure();visibility();
    return()=>{observer.disconnect();resize.disconnect();cancelAnimationFrame(frame);
      window.removeEventListener('scroll',scroll);document.removeEventListener('visibilitychange',visibility)};
  },[]);
  useEffect(()=>{if(!paused)frozen.current=progress},[progress,paused]);
  const travelled=paused?frozen.current:progress;
  const copyOpacity=1-ease(.12,.58,progress);
  const landmark=paused?'Journey paused':progress<.015?'Scroll to walk':collection.stages[progress<.37?0:progress<.71?1:2];
  return <section ref={section} className={'season-journey'+(unavailable?' unavailable':'')} aria-label={collection.name+' world'}>
    <div className="season-entry-marker" id="inside" aria-hidden="true"/>
    <div ref={sticky} className="season-sticky" data-world-ready={ready}>
      <div className="season-stage" aria-hidden="true">
        <Stage season={season} progress={travelled} paused={paused} visible={visible} onReady={setReady} onUnavailable={noRenderer}/>
      </div>
      <div className="season-copy" inert={copyOpacity<.01} style={{opacity:copyOpacity}}>
        <span className="eyebrow">{collection.name} collection</span>
        <h1 lang="ko" className="collection-hangul">{season==='christmas'?'겨울 마을':'한밤'}</h1>
        <div className="collection-caption">
          <small><i lang="ko-Latn">{season==='christmas'?'Gyeoul maeul':'Hanbam'}</i> · {season==='christmas'?'Winter village':'Deep night'}</small>
          <em>{season==='christmas'?'Where the snow holds the last light.':'When the stars come into focus.'}</em>
        </div>
        <p>{collection.intro}</p>
        {season!=='christmas'&&<a className="journey-enter" href={unavailable?"#objects":"#inside"}>{unavailable?"Explore the prints":collection.enter}</a>}
      </div>
      <div className="journey-rail">
        <div className="journey-location"><span>{unavailable?"3D view unavailable":landmark}</span><small>Horizon {Math.round(progress*100)}%</small>
          <progress max="1" value={progress} aria-label={collection.name+' journey progress'}/></div>
        <SereinMusic theme={season}/>
        <a className="journey-objects" href="#objects">View prints</a>
      </div>
    </div>
  </section>;
}

function Objects({season,listing=false}:{season:Season;listing?:boolean}){
  const c=seasonalCollections[season],base='/serein/'+season;
  const Heading=listing?'h1':'h2';
  return <section id="objects" className={'season-objects'+(listing?' is-listing':'')}>
    <span className="eyebrow">{c.name} collection</span>
    <Heading>{season==='christmas'?'From the village':'Objects after dark'}</Heading>
    <div className="study-grid">{c.studies.map(study=><article key={study.id}>
      <a className={'study-image study-'+study.id} href={`${base}/object/${study.id}`} aria-label={'Explore '+study.name}>
        <img src={studyAsset(study.image)} alt={study.description} loading="lazy"/>
      </a>
      <div className="study-caption"><span className="eyebrow">{study.kind}</span>
        <h3><a href={`${base}/object/${study.id}`}>{study.name}</a></h3><p>{study.description}</p></div>
    </article>)}</div>
    <a className="pill" href={base+'/commission'}>Request a custom print</a>
  </section>;
}

function ObjectStudy({season,id}:{season:Season;id:string}){
  const collection=seasonalCollections[season], base='/serein/'+season;
  const study=collection.studies.find(s=>s.id===id)!;
  return <section className="study-detail">
    <a className="study-back" href={base+'/collection'}>All {collection.name} objects</a>
    <div className={'study-image study-'+study.id}><img src={studyAsset(study.image)} alt={study.description}/></div>
    <div><span className="eyebrow">{collection.name} / {study.kind}</span>
      <h1>{study.name}</h1><p>{study.description}</p>
      <a className="pill" href={base+'/commission?object='+encodeURIComponent(study.name)}>Discuss this print</a></div>
  </section>;
}

export default function SeasonalWorld({season,path=[]}:{season:Season;path?:string[]}){
  const c=seasonalCollections[season],base='/serein/'+season,page=path[0]||'home';
  const home=page==='home'||page==='explore';
  const [paused,setPaused]=useState(false);
  const toggleMotion=useCallback(()=>setPaused(value=>!value),[]);
  useEffect(()=>{
    const preference=matchMedia('(prefers-reduced-motion: reduce)');
    const sync=()=>setPaused(preference.matches);sync();
    preference.addEventListener('change',sync);return()=>preference.removeEventListener('change',sync);
  },[]);
  const brand={...serein,tagline:c.principle,principle:c.principle,story:c.story,
    bg:season==='christmas'?'#f5f0e4':'#161322',ink:season==='christmas'?'#193d32':'#eee7f3',objectColor:c.palette[0].hex};
  const illustration=(image:string,alt:string)=><img className="collection-illustration" src={studyAsset(image)} alt={alt}/>;
  return <div className={`brand brand-serein font-serif season ${season} ${home?'is-journey':''}`}>
    <StudioHeader brand={brand} basePath={base} theme={season} page={page} paused={paused} toggleMotion={toggleMotion}/>
    <main id="main">
      {home?<><WorldJourney season={season} paused={paused}/><Objects season={season}/></>:
        page==='collection'?<Objects season={season} listing/>:
        page==='object'?<ObjectStudy season={season} id={path[1]}/>:
        page==='studio'?<Studio b={brand} paused={paused} basePath={base}
          illustration={illustration(season+'.webp',c.name+' collection setting')}/>:
        page==='materials'?<Materials b={brand} basePath={base} paused={paused} palette={c.palette}/>:
        page==='process'?<Process b={brand} basePath={base} paused={paused} illustrate={step=>{
          const study=c.studies[step%c.studies.length];return illustration(study.image,study.description);
        }}/>:
        <Commission key={base+page} brand={brand} contact={page==='contact'} paused={paused}
          collection={season}/>}
    </main>
    <StudioFooter brand={brand} basePath={base}/>
  </div>;
}
