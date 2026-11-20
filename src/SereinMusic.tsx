'use client';
import {useEffect,useRef,useState} from 'react';
import {createScore,type ScoreTheme} from './sereinScore';

const preference='serein.rose.musicMuted';

export default function SereinMusic({theme='rose'}:{theme?:ScoreTheme}={}){
  const wanted=useRef(true), applyPreference=useRef<()=>void>(()=>{});
  const [muted,setMuted]=useState(false);
  useEffect(()=>{
    let player:ReturnType<typeof createScore>|undefined,disposed=false;
    let fadeTimer:ReturnType<typeof setTimeout>|undefined;
    try{wanted.current=localStorage.getItem(preference)!=='true'}catch{wanted.current=true}
    setMuted(!wanted.current);

    const sync=()=>{
      clearTimeout(fadeTimer);
      if(disposed)return;
      if(document.hidden||!wanted.current){
        if(player?.ctx.state==='running'){
          player.fade();
          fadeTimer=setTimeout(()=>{if(!disposed&&(!wanted.current||document.hidden))void player?.ctx.suspend().catch(()=>{})},95);
        }
        return;
      }
      try{
        if(!player)player=createScore(new AudioContext(),theme);
        const current=player;
        const play=()=>{
          if(disposed||player!==current)return;
          if(wanted.current&&!document.hidden)current.play();
          else void current.ctx.suspend().catch(()=>{});
        };
        if(current.ctx.state==='running')play();
        else void current.ctx.resume().then(play).catch(()=>{});
      }catch{/* The next gesture retries if this device gated audio initialization. */}
    };
    const unlock=()=>{if(wanted.current&&player?.ctx.state!=='running')sync()};
    const storage=(event:StorageEvent)=>{
      if(event.key!==preference&&event.key!==null)return;
      wanted.current=event.newValue!=='true';setMuted(!wanted.current);sync();
    };
    applyPreference.current=sync;sync();
    document.addEventListener('pointerdown',unlock);
    document.addEventListener('pointerup',unlock);
    document.addEventListener('keydown',unlock);
    document.addEventListener('visibilitychange',sync);
    window.addEventListener('storage',storage);
    return()=>{
      disposed=true;clearTimeout(fadeTimer);applyPreference.current=()=>{};
      document.removeEventListener('pointerdown',unlock);document.removeEventListener('pointerup',unlock);
      document.removeEventListener('keydown',unlock);document.removeEventListener('visibilitychange',sync);
      window.removeEventListener('storage',storage);player?.close();
    };
  },[theme]);

  function toggle(){
    const nextMuted=wanted.current;
    wanted.current=!nextMuted;setMuted(nextMuted);
    try{localStorage.setItem(preference,String(nextMuted))}catch{}
    applyPreference.current();
  }
  return <div className="serein-music"><button type="button" onClick={toggle}>{muted?'Unmute music':'Mute music'}</button></div>;
}
