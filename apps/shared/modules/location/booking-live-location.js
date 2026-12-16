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
export async function startBookingLiveLocation({supabase,bookingId,onUpdate=()=>{},onStatus=()=>{},onEnded=()=>{}}){
 const consent=await invoke(supabase,{action:"consent",booking_id:bookingId});
 let closed=false,busy=false,statusBusy=false,trackingActive=!!consent.tracking_active,loopsStarted=false;
 let sendTimer=null,readTimer=null,statusTimer=null;
 const clearTimers=()=>{
  if(sendTimer!==null)clearInterval(sendTimer);
  if(readTimer!==null)clearInterval(readTimer);
  if(statusTimer!==null)clearInterval(statusTimer);
  sendTimer=readTimer=statusTimer=null;
  document.removeEventListener("visibilitychange",visibility);
 };
 const read=async()=>{
  if(closed||document.visibilityState==="hidden"||!trackingActive)return;
  try{const result=await invoke(supabase,{action:"read",booking_id:bookingId});onUpdate(result.locations||[]);}
  catch(e){onStatus(e.message||"Live location refresh unavailable.");}
 };
 const send=async()=>{
  if(closed||busy||document.visibilityState==="hidden"||!trackingActive)return;
  busy=true;
  try{const p=await currentPosition();await invoke(supabase,{action:"update",booking_id:bookingId,...p});}
  catch(e){onStatus(e.message||"Your location could not be shared.");}
  finally{busy=false;}
 };
 const visibility=()=>{if(document.visibilityState==="visible"&&trackingActive){void send();void read();}};
 async function beginTracking(){
  if(closed||loopsStarted)return;
  loopsStarted=true;trackingActive=true;
  onStatus("Both participants have agreed. Live location sharing is now active for this booking.");
  await send();await read();
  if(closed)return;
  sendTimer=setInterval(send,15000);
  readTimer=setInterval(read,15000);
  document.addEventListener("visibilitychange",visibility);
 }
 async function checkStatus(){
  if(closed||statusBusy)return;
  statusBusy=true;
  try{
   const status=await invoke(supabase,{action:"status",booking_id:bookingId});
   if(status.ended||status.own_consent===false||(trackingActive&&!status.tracking_active)){
    const wasActive=trackingActive,wasWithdrawn=status.own_consent===false&&!status.ended;
    trackingActive=false;closed=true;clearTimers();onUpdate([]);
    onStatus(wasWithdrawn?"Your sharing consent was withdrawn or reset. Tap Share live location to consent again.":wasActive?"Live location sharing has ended for this booking.":"This booking's live-location session has ended. Start a new request only if the booking is still active.");
    onEnded();return;
   }
   if(status.tracking_active&&!trackingActive){await beginTracking();return;}
   if(!trackingActive)onStatus("Sharing request saved. Waiting for the other booking participant to choose Share live location. Tracking has not started yet.");
  }catch(e){onStatus(e.message||"Could not refresh live-location consent status.");}
  finally{statusBusy=false;}
 }
 const controller={
  active:true,
  get trackingActive(){return trackingActive;},
  destroy(){if(closed)return;closed=true;clearTimers();},
  async stop(){
   if(closed)return;
   const wasTracking=trackingActive;
   closed=true;clearTimers();
   await invoke(supabase,{action:wasTracking?"stop":"withdraw",booking_id:bookingId});
   onUpdate([]);
   onStatus(wasTracking?"Live location sharing stopped for this booking.":"Your sharing request was withdrawn. The other participant must choose again before tracking starts.");
  }
 };
 statusTimer=setInterval(checkStatus,5000);
 if(trackingActive)await beginTracking();
 else{
  onStatus("Sharing request saved. Waiting for the other booking participant to choose Share live location. Tracking has not started yet.");
  void checkStatus();
 }
 return controller;
}
