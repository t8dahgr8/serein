export type ScoreTheme = 'rose' | 'christmas' | 'midnight';
type MusicalTheme = Exclude<ScoreTheme,'midnight'>;
type PlayNote = (midi:number,at:number,length:number,level:number)=>void;
type PlayChord = (pitches:number[],at:number)=>void;

const winterHarmony = [[55,59,62,67],[52,55,59,64],[48,52,55,60],[50,54,57,62]];
const roseHarmony = [[48,55,59,64],[45,52,55,60],[41,48,55,60],[43,50,57,62]];

// Air and small, isolated sounds share the same transport and audio clock.
function createNightAir(ctx:AudioContext) {
  const duration=9;
  const air=ctx.createBuffer(2,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate);
  for(let channel=0;channel<air.numberOfChannels;channel++){
    const samples=air.getChannelData(channel);
    let drift=0;
    for(let i=0;i<samples.length;i++){
      drift=.976*drift+.024*(2*Math.random()-1);
      samples[i]=drift;
    }
  }
  const transport=ctx.createGain();
  transport.gain.value=0;
  transport.connect(ctx.destination);
  let current:AudioBufferSourceNode|undefined;
  let closed=false;
  const accents=new Set<OscillatorNode>();
  function accent(at:number,glass:boolean){
    const pitch=glass?540+Math.random()*80:780+Math.random()*90;
    const length=glass?2.4:.32;
    const pan=ctx.createStereoPanner();
    pan.pan.value=(Math.random()-.5)*.85;
    pan.connect(transport);
    let remaining=2;
    for(const partial of [0,1]){
      const source=ctx.createOscillator(),env=ctx.createGain();
      const hz=pitch*(partial?(glass?2.64:1.83):1);
      source.frequency.setValueAtTime(hz,at);
      if(!glass)source.frequency.exponentialRampToValueAtTime(hz*.47,at+.14);
      const tail=partial?length*.45:length;
      env.gain.setValueAtTime(0,at);
      env.gain.linearRampToValueAtTime((glass?.016:.019)*(partial?.21:1),at+(glass?.04:.012));
      env.gain.exponentialRampToValueAtTime(.00001,at+tail);
      source.connect(env);env.connect(pan);accents.add(source);
      source.onended=()=>{
        accents.delete(source);source.disconnect();env.disconnect();
        if(--remaining===0)pan.disconnect();
      };
      source.start(at);source.stop(at+tail+.02);
    }
  }
  function swell(at:number){
    const source=ctx.createBufferSource(),envelope=ctx.createGain();
    current=source;source.buffer=air;
    envelope.gain.setValueAtTime(0,at);
    envelope.gain.linearRampToValueAtTime(.065,at+3.8);
    envelope.gain.linearRampToValueAtTime(0,at+duration);
    source.connect(envelope);envelope.connect(transport);
    source.onended=()=>{
      source.disconnect();envelope.disconnect();
      if(!closed)swell(ctx.currentTime+9+Math.random()*8);
    };
    source.start(at);
    accent(at+2.3+Math.random()*1.7,true);
    accent(at+duration+3+Math.random()*3.5,false);
  }
  return {
    ctx,
    play(){
      if(closed)return;
      transport.gain.setTargetAtTime(1,ctx.currentTime,.06);
      if(!current)swell(ctx.currentTime+.05);
    },
    fade(){transport.gain.setTargetAtTime(0,ctx.currentTime,.017)},
    close(){
      closed=true;current?.stop();accents.forEach(source=>source.stop());transport.disconnect();
      void ctx.close().catch(()=>{});
    }
  };
}

function winterChordBed(ctx:AudioContext,master:GainNode,delay:DelayNode,nodes:Set<OscillatorNode>):PlayChord {
  const voices=new Map<number,GainNode>();
  const level=.016, overlap=.35;
  const rise=Float32Array.from({length:65},(_,i)=>level*Math.sin(i/64*Math.PI/2));
  const fall=rise.slice().reverse();
  let previous:number[]=[];

  return (pitches,at)=>{
    // Keep common tones on the same oscillator, at the same phase and level.
    for(const midi of previous){
      if(!pitches.includes(midi))voices.get(midi)!.gain.setValueCurveAtTime(fall,at,overlap);
    }
    for(const midi of pitches){
      if(previous.includes(midi))continue;
      let voice=voices.get(midi);
      if(!voice){
        const source=ctx.createOscillator(),gain=ctx.createGain();
        source.frequency.value=440*2**((midi-69)/12);
        gain.gain.value=0;
        source.connect(gain);gain.connect(master);gain.connect(delay);
        source.onended=()=>{nodes.delete(source);source.disconnect();gain.disconnect()};
        nodes.add(source);voices.set(midi,gain);source.start(at);
        voice=gain;
      }
      voice.gain.setValueCurveAtTime(rise,at,overlap);
    }
    previous=pitches;
  };
}

export function schedulePhrase(theme:MusicalTheme,index:number,at:number,note:PlayNote,
  playChord:PlayChord=(pitches,time)=>pitches.forEach(n=>note(n,time,10,.035))) {
  const winter=theme==='christmas', chords=winter?winterHarmony:roseHarmony;
  const chord=chords[index%chords.length];
  playChord(chord,at);
  const pattern=winter?[0,2,3,1,2,0]:[0,2,1,3];
  const beat=winter?.8:2;
  pattern.forEach((n,i)=>
    note(chord[n]+(winter?24:12),at+i*beat,winter?2.8:4,winter?.026:.045));
  return pattern.length*beat;
}

export function createScore(ctx:AudioContext,theme:ScoreTheme) {
  if(theme==='midnight')return createNightAir(ctx);
  const musicalTheme:MusicalTheme=theme;
  const master=ctx.createGain(), transport=ctx.createGain(),delay=ctx.createDelay(2);
  const feedback=ctx.createGain(),wet=ctx.createGain();
  master.gain.value=0;transport.gain.value=0;
  master.connect(transport);transport.connect(ctx.destination);
  delay.delayTime.value=.75;
  feedback.gain.value=.28;wet.gain.value=.25;
  delay.connect(feedback);feedback.connect(delay);delay.connect(wet);wet.connect(master);
  const nodes=new Set<OscillatorNode>();
  const note:PlayNote=(midi,at,length,level)=>{
    const source=ctx.createOscillator(),env=ctx.createGain();
    source.frequency.value=440*2**((midi-69)/12);
    env.gain.setValueAtTime(.00001,at);
    env.gain.linearRampToValueAtTime(level,at+(theme==='christmas'?.025:1.1));
    env.gain.exponentialRampToValueAtTime(.0001,at+length);
    source.connect(env);env.connect(master);env.connect(delay);
    nodes.add(source);
    source.onended=()=>{nodes.delete(source);source.disconnect();env.disconnect()};
    source.start(at);source.stop(at+length+.04);
  };

  const harmony=musicalTheme==='christmas'?winterChordBed(ctx,master,delay,nodes):undefined;
  let next:number|undefined, phrase=0, opened=false;
  function tick(){
    if(ctx.state!=='running')return;
    const now=ctx.currentTime;
    if(next===undefined||next<now-.15)next=now+.045;
    while(next<now+.85)next+=schedulePhrase(musicalTheme,phrase++,next,note,harmony);
  }
  const timer=setInterval(tick,240);
  return {
    ctx,
    play(){
      const now=ctx.currentTime;
      if(!opened){
        opened=true;
        // The first phrase is about 3 dB above the original .25 master level.
        master.gain.setValueAtTime(0,now);
        master.gain.linearRampToValueAtTime(.35,now+.42);
        master.gain.setValueAtTime(.35,now+13);
        master.gain.linearRampToValueAtTime(.25,now+21);
      }
      transport.gain.setTargetAtTime(1,now,.024);tick();
    },
    fade(){transport.gain.setTargetAtTime(0,ctx.currentTime,.017)},
    close(){
      clearInterval(timer);
      nodes.forEach(n=>{try{n.stop()}catch{}});
      void ctx.close().catch(()=>{});
    }
  };
}
