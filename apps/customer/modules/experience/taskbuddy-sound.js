const STORAGE_PREFIX="taskbuddy_sound_enabled_v1_";
const patterns=[
  ["booking-created",/booking.*(placed|submitted|confirmed)|request.*submitted/i,[523.25,659.25,783.99]],
  ["partner-matched",/match|partner.*assign/i,[587.33,739.99]],
  ["travel-update",/route|en route|on the way|arrived/i,[440,554.37,659.25]],
  ["work-started",/work.*(start|started)|started.*work/i,[493.88,587.33]],
  ["payment-success",/payment.*(success|paid)|paid.*success/i,[523.25,659.25,1046.5]],
  ["booking-complete",/booking.*(complete|completed)|work.*complete|invoice|receipt|completion/i,[659.25,783.99,987.77]]
];
let context=null,enabled=true,unlocked=false,lastCueKey="",lastCueAt=0,storageKey=STORAGE_PREFIX+"app";
function readPreference(){try{return localStorage.getItem(storageKey)!=="off";}catch{return true;}}
function persist(){try{localStorage.setItem(storageKey,enabled?"on":"off");}catch{}}
function unlock(){
  try{
    context??=new (window.AudioContext||window.webkitAudioContext)();
    if(context.state==="suspended")context.resume();
    unlocked=true;
  }catch{unlocked=false;}
}
function play(frequencies,{gainLevel=.055,noteGap=.105,noteLength=.19,wave="sine"}={}){
  if(!enabled||!unlocked||document.hidden)return false;
  try{
    context??=new (window.AudioContext||window.webkitAudioContext)();
    if(context.state==="suspended")context.resume();
    const now=context.currentTime;
    frequencies.forEach((frequency,index)=>{
      const start=now+index*noteGap,osc=context.createOscillator(),gain=context.createGain();
      osc.type=wave;osc.frequency.setValueAtTime(frequency,start);
      gain.gain.setValueAtTime(.0001,start);
      gain.gain.exponentialRampToValueAtTime(gainLevel,start+.035);
      gain.gain.exponentialRampToValueAtTime(.0001,start+noteLength);
      osc.connect(gain);gain.connect(context.destination);
      osc.start(start);osc.stop(start+noteLength+.015);
    });
    return true;
  }catch{return false;}
}
function preview(){play([523.25,659.25],{gainLevel:.045,noteGap:.09,noteLength:.16});}
function playIncomingOrderPhrase(){
  play([659.25,783.99,987.77,783.99,1046.5],{gainLevel:.12,noteGap:.145,noteLength:.29,wave:"sine"});
}
export function playTaskBuddyIncomingOrderCue(){
  if(!enabled||!unlocked||document.hidden)return false;
  const now=Date.now();
  if(lastCueKey==="incoming-order"&&now-lastCueAt<8000)return false;
  lastCueKey="incoming-order";lastCueAt=now;
  playIncomingOrderPhrase();
  window.setTimeout(()=>{if(enabled&&unlocked&&!document.hidden)playIncomingOrderPhrase();},1150);
  return true;
}
export function playTaskBuddyCue(message){
  if(!enabled||!unlocked||typeof message!=="string"||document.hidden)return false;
  const now=Date.now();
  const match=patterns.find(([,pattern])=>pattern.test(message));
  if(!match)return false;
  if(match[0]===lastCueKey&&now-lastCueAt<4000)return false;
  lastCueKey=match[0];lastCueAt=now;
  return play(match[2]);
}
export function mountTaskBuddySound({appId="app"}={}){
  storageKey=STORAGE_PREFIX+appId;
  enabled=readPreference();
  const button=document.createElement("button");
  button.type="button";button.id="taskbuddy-sound-toggle";
  button.setAttribute("aria-pressed",String(enabled));
  button.setAttribute("aria-label","TaskBuddy sound effects");
  button.title="Turn TaskBuddy sound effects on or off";
  Object.assign(button.style,{
    position:"fixed",right:"14px",bottom:"86px",zIndex:"9998",
    border:"1px solid #78b9dc",borderRadius:"999px",padding:"9px 13px",
    background:"#092b43",color:"#fff",font:"600 12px system-ui",
    boxShadow:"0 5px 18px #00182766"
  });
  const refresh=()=>{
    button.textContent=enabled?"♪ Sound on":"♪ Sound off";
    button.setAttribute("aria-pressed",String(enabled));
  };
  button.addEventListener("click",()=>{
    unlock();enabled=!enabled;persist();refresh();
    if(enabled)preview();
  });
  document.addEventListener("pointerdown",unlock,{once:true,passive:true});
  document.addEventListener("keydown",unlock,{once:true});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&context?.state==="suspended")context.resume().catch(()=>{});});
  document.body.appendChild(button);refresh();
  return {appId,refresh};
}
