import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source=await readFile(new URL("../apps/customer/modules/location/booking-live-location.js",import.meta.url),"utf8");
const {startBookingLiveLocation}=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));

function environment(){
 const intervals=new Map();let next=0;
 const originalSetInterval=globalThis.setInterval,originalClearInterval=globalThis.clearInterval;
 const originalDocument=globalThis.document,originalNavigator=Object.getOwnPropertyDescriptor(globalThis,"navigator");
 globalThis.setInterval=(fn,ms)=>{const id=++next;intervals.set(id,{fn,ms});return id;};
 globalThis.clearInterval=id=>intervals.delete(id);
 globalThis.document={visibilityState:"visible",addEventListener(){},removeEventListener(){}};
 Object.defineProperty(globalThis,"navigator",{configurable:true,value:{geolocation:{getCurrentPosition(ok){ok({coords:{latitude:25.6,longitude:85.1,accuracy:12}});}}}});
 return {
  intervals,
  restore(){
   globalThis.setInterval=originalSetInterval;globalThis.clearInterval=originalClearInterval;
   if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;
   if(originalNavigator)Object.defineProperty(globalThis,"navigator",originalNavigator);else delete globalThis.navigator;
  }
 };
}
function client(state){
 const calls=[];
 const supabase={functions:{invoke:async(_name,{body})=>{
  calls.push(body.action);
  if(body.action==="consent")return {data:{success:true,tracking_active:!!state.active,own_consent:state.ownConsent!==false,consent:{customer:true,partner:!!state.active}},error:null};
  if(body.action==="status")return {data:{success:true,tracking_active:!!state.active,ended:!!state.ended,own_consent:state.ownConsent!==false,consent:{customer:true,partner:!!state.active}},error:null};
  if(body.action==="update")return {data:{success:true,recorded:true},error:null};
  if(body.action==="read")return {data:{success:true,locations:[]},error:null};
  if(body.action==="stop"){state.active=false;state.ended=true;return {data:{success:true},error:null};}
  if(body.action==="withdraw"){state.active=false;return {data:{success:true,withdrawn:true},error:null};}
  throw new Error("Unexpected action "+body.action);
 }}};
 return {supabase,calls};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function statusTimer(env){const entry=[...env.intervals.values()].find(x=>x.ms===5000);assert.ok(entry,"status polling timer should exist");return entry.fn;}

test("first participant waits, then begins automatically when the second participant consents",async()=>{
 const env=environment(),state={active:false,ended:false},mock=client(state);
 try{
  const controller=await startBookingLiveLocation({supabase:mock.supabase,bookingId:"00000000-0000-4000-8000-000000000001"});
  await tick();
  assert.equal(controller.active,true);assert.equal(controller.trackingActive,false);
  assert.ok(mock.calls.includes("status"));
  state.active=true;
  await statusTimer(env)();
  assert.equal(controller.trackingActive,true);
  assert.ok(mock.calls.includes("update"));assert.ok(mock.calls.includes("read"));
  await controller.stop();
  assert.ok(mock.calls.includes("stop"));
  assert.equal(env.intervals.size,0);
 }finally{env.restore();}
});

test("a pending participant can cancel the request without starting tracking",async()=>{
 const env=environment(),state={active:false,ended:false},mock=client(state);
 try{
  const controller=await startBookingLiveLocation({supabase:mock.supabase,bookingId:"00000000-0000-4000-8000-000000000002"});
  await tick();
  assert.equal(controller.trackingActive,false);
  await controller.stop();
  assert.ok(mock.calls.includes("withdraw"));
  assert.ok(!mock.calls.includes("update"));
  assert.equal(env.intervals.size,0);
 }finally{env.restore();}
});

test("an active client detects when the other participant ends sharing",async()=>{
 const env=environment(),state={active:true,ended:false},mock=client(state);let ended=0;
 try{
  const controller=await startBookingLiveLocation({supabase:mock.supabase,bookingId:"00000000-0000-4000-8000-000000000003",onEnded:()=>ended++});
  assert.equal(controller.trackingActive,true);
  state.active=false;state.ended=true;
  await statusTimer(env)();
  assert.equal(ended,1);
  assert.equal(env.intervals.size,0);
 }finally{env.restore();}
});


test("a remote withdrawal clears the waiting participant's local consent state",async()=>{
 const env=environment(),state={active:false,ended:false,ownConsent:true},mock=client(state);let ended=0;
 try{
  const controller=await startBookingLiveLocation({supabase:mock.supabase,bookingId:"00000000-0000-4000-8000-000000000004",onEnded:()=>ended++});
  await tick();
  assert.equal(controller.trackingActive,false);
  state.ownConsent=false;
  await statusTimer(env)();
  assert.equal(ended,1);
  assert.equal(env.intervals.size,0);
  assert.ok(!mock.calls.includes("update"));
 }finally{env.restore();}
});
