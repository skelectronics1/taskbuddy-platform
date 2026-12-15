const LOCATION_ENDPOINT="taskbuddy-booking-live-location";
async function currentPosition(){
 if(globalThis.Capacitor?.isNativePlatform?.()){
  const {Geolocation}=await import("https://cdn.jsdelivr.net/npm/@capacitor/geolocation@9.0.0/+esm");
  let permission=await Geolocation.checkPermissions();
  if(permission.location!=="granted"&&permission.coarseLocation!=="granted")permission=await Geolocation.requestPermissions();
  if(permission.location!=="granted"&&permission.coarseLocation!=="granted")throw new Error("Location permission is required. You can still use TaskBuddy without live tracking.");
  const p=await Geolocation.getCurrentPosition({enableHighAccuracy:true,timeout:15000,maximumAge:10000});
  return {latitude:p.coords.latitude,longitude:p.coords.longitude,accuracy_m:p.coords.accuracy??null};
 }
 if(!navigator.geolocation)throw new Error("This device does not provide location access.");
 return await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(p=>resolve({latitude:p.coords.latitude,longitude:p.coords.longitude,accuracy_m:p.coords.accuracy??null}),e=>reject(new Error(e.code===1?"Location permission denied. Enable it in device settings or continue without tracking.":"Current location is unavailable. Check GPS and network, then retry.")),{enableHighAccuracy:true,timeout:15000,maximumAge:10000}));
}
async function invoke(supabase,body){
 const {data,error}=await supabase.functions.invoke(LOCATION_ENDPOINT,{body});
 if(error)throw error;
 if(!data?.success)throw new Error(data?.error||"Live location operation failed.");
 return data;
}
export async function withdrawBookingLiveLocation({supabase,bookingId}){
 return await invoke(supabase,{action:"withdraw",booking_id:bookingId});
}
export async function startBookingLiveLocation({supabase,bookingId,onUpdate=()=>{},onStatus=()=>{}}){
 const consent=await invoke(supabase,{action:"consent",booking_id:bookingId});
 if(!consent.tracking_active){onStatus("Waiting for the other booking participant to give consent. Tracking has not started.");return {active:false,consent:consent.consent,destroy(){},stop:async()=>{}};}
 let closed=false,busy=false;
 const read=async()=>{if(closed||document.visibilityState==="hidden")return;try{const result=await invoke(supabase,{action:"read",booking_id:bookingId});onUpdate(result.locations||[]);}catch(e){onStatus(e.message||"Live location refresh unavailable.");}};
 const send=async()=>{if(closed||busy||document.visibilityState==="hidden")return;busy=true;try{const p=await currentPosition();await invoke(supabase,{action:"update",booking_id:bookingId,...p});}catch(e){onStatus(e.message||"Your location could not be shared.");}finally{busy=false;}};
 await send();await read();
 const sendTimer=setInterval(send,15000),readTimer=setInterval(read,15000);
 const visibility=()=>{if(document.visibilityState==="visible"){send();read();}};
 document.addEventListener("visibilitychange",visibility);
 return {
  active:true,
  consent:consent.consent,
  destroy(){if(closed)return;closed=true;clearInterval(sendTimer);clearInterval(readTimer);document.removeEventListener("visibilitychange",visibility);},
  async stop(){if(closed)return;closed=true;clearInterval(sendTimer);clearInterval(readTimer);document.removeEventListener("visibilitychange",visibility);await invoke(supabase,{action:"stop",booking_id:bookingId});onUpdate([]);onStatus("Live location sharing stopped for this booking.");}
 };
}
