const MAP_MODULE_URL="https://cdn.jsdelivr.net/npm/@capgo/capacitor-native-map@9.0.0/+esm";
let nativeMapModulePromise;
async function loadNativeMap(){
 if(!globalThis.Capacitor?.isNativePlatform?.())throw new Error("The in-app native map is available in the Android app. Use Google Maps search on web.");
 nativeMapModulePromise??=import(MAP_MODULE_URL);
 const module=await nativeMapModulePromise;
 if(!module.NativeMap?.create)throw new Error("TaskBuddy map plugin is not available in this build. Install the latest app update.");
 return module.NativeMap;
}
const validPoint=p=>p&&Number.isFinite(Number(p.lat))&&Number.isFinite(Number(p.lng))&&Math.abs(Number(p.lat))<=90&&Math.abs(Number(p.lng))<=180;
async function createReadyMap(NativeMap,options){
 let resolveReady;
 const ready=new Promise(resolve=>{resolveReady=resolve;});
 const map=await NativeMap.create(options,()=>resolveReady());
 let timeout;
 try{
  await Promise.race([ready,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error("Google Map did not finish loading. Check the Maps API key, billing and network.")),12000);})]);
  return map;
 }catch(error){
  try{await map.destroy();}catch{}
  throw error;
 }finally{clearTimeout(timeout);}
}
export async function mountTaskBuddyMapPicker({element,initialPoint,onPick=()=>{},id="taskbuddy-booking-pin"}){
 if(!element)throw new Error("Map container is missing.");
 const NativeMap=await loadNativeMap();
 const center=validPoint(initialPoint)?{lat:Number(initialPoint.lat),lng:Number(initialPoint.lng)}:{lat:22.9734,lng:78.6569};
 const map=await createReadyMap(NativeMap,{id,element,config:{center,zoom:validPoint(initialPoint)?16:5,androidLiteMode:false}});
 let markerId=null,closed=false;
 const place=async(lat,lng)=>{
  if(closed||!Number.isFinite(lat)||!Number.isFinite(lng))return;
  if(markerId)await map.removeMarker(markerId);
  markerId=await map.addMarker({coordinate:{lat,lng},title:"TaskBuddy service location",snippet:"Drag this pin to the exact booking destination",draggable:true});
  await map.setCamera({coordinate:{lat,lng},zoom:16,angle:45,animate:true});
  onPick(lat,lng);
 };
 await map.setOnMapClickListener(({latitude,longitude})=>{void place(latitude,longitude);});
 await map.setOnMarkerDragEndListener(({latitude,longitude})=>{onPick(latitude,longitude);});
 if(validPoint(initialPoint))await place(center.lat,center.lng);
 return {map,async destroy(){if(closed)return;closed=true;await map.destroy();}};
}
export async function mountTaskBuddyTrackingMap({element,initialPoints=[],id="taskbuddy-live-booking-map"}){
 if(!element)throw new Error("Map container is missing.");
 const NativeMap=await loadNativeMap();
 const usable=initialPoints.filter(p=>validPoint({lat:p.latitude,lng:p.longitude}));
 const first=usable[0];
 const center=first?{lat:Number(first.latitude),lng:Number(first.longitude)}:{lat:22.9734,lng:78.6569};
 const map=await createReadyMap(NativeMap,{id,element,config:{center,zoom:first?15:5,androidLiteMode:false}});
 const markerIds=new Map();let closed=false;
 const update=async(points=[])=>{
  if(closed)return;
  const list=points.filter(p=>validPoint({lat:p.latitude,lng:p.longitude}));
  const active=new Set(list.map(p=>p.participant_role));
  for(const [role,markerId] of markerIds){if(!active.has(role)){await map.removeMarker(markerId);markerIds.delete(role);}}
  for(const p of list){
   const role=p.participant_role,coordinate={lat:Number(p.latitude),lng:Number(p.longitude)};
   if(markerIds.has(role)){await map.removeMarker(markerIds.get(role));markerIds.delete(role);}
   const markerId=await map.addMarker({coordinate,title:role==="partner"?"TaskBuddy Partner":"Customer",snippet:"Location updated "+new Date(p.recorded_at).toLocaleTimeString()});
   markerIds.set(role,markerId);
  }
  if(list.length===1)await map.setCamera({coordinate:{lat:Number(list[0].latitude),lng:Number(list[0].longitude)},zoom:15,angle:45,animate:true});
  else if(list.length>1){const a=list[0],b=list[1];await map.setCamera({coordinate:{lat:(Number(a.latitude)+Number(b.latitude))/2,lng:(Number(a.longitude)+Number(b.longitude))/2},zoom:13,angle:45,animate:true});}
 };
 await update(initialPoints);
 return {map,update,async destroy(){if(closed)return;closed=true;await map.destroy();}};
}
