const SCRIPT_ID = "taskbuddy-google-maps-js";
let mapsPromise;
function loadMaps(key) {
  if (!key) return Promise.reject(new Error("Website Maps key is not configured. You can still enter your address manually."));
  if (window.google?.maps?.importLibrary) return Promise.resolve(window.google.maps);
  if (mapsPromise) return mapsPromise;
  mapsPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.id = SCRIPT_ID; script.async = true; script.defer = true;
    script.src = "https://maps.googleapis.com/maps/api/js?key=" + encodeURIComponent(key) + "&v=weekly&loading=async&libraries=places";
    script.onload = () => window.google?.maps?.importLibrary ? resolve(window.google.maps) : reject(new Error("Google Maps JavaScript API did not initialize."));
    script.onerror = () => { mapsPromise = null; reject(new Error("Google Maps could not load. Check Website key restrictions and enabled APIs.")); };
    document.head.appendChild(script);
  });
  return mapsPromise;
}
export function initCustomerMapsWeb(o) {
  const {apiKey,dialog,closeButton,searchInput,suggestions,mapElement,status,confirmButton,onPlaceSelected,onPinSelected,beforeOpen}=o;
  const mapButtons = o.mapButtons || (o.mapButton ? [o.mapButton] : []);
  let enabled=false,map=null,marker=null,markerDragListener=null,point=null,places=null,timer=null,selectedAddress="",geocodeRequest=0,locationBiasCenter=null;
  const close=()=>{dialog.classList.add("hidden");document.body.style.overflow="";};
  const fail=e=>{status.textContent=e?.message||"Maps unavailable. Enter your address manually.";};
  async function loadPlaces(){const g=await loadMaps(apiKey);if(!places)places=await g.importLibrary("places");return places;}
  async function resolvePinAddress(p){
    const request=++geocodeRequest;
    selectedAddress="";searchInput.value="";
    status.textContent="Finding the address for this map pin…";
    try{
      const result=await new google.maps.Geocoder().geocode({location:p});
      if(request!==geocodeRequest)return;
      const address=result.results?.[0]?.formatted_address;
      if(!address)throw new Error("No readable address was found for this pin. You can still confirm the map point and enter the address manually.");
      selectedAddress=address;searchInput.value=address;
      status.textContent="Address found. Review it, then confirm the pin location.";
    }catch(e){
      if(request!==geocodeRequest)return;
      selectedAddress="";
      status.textContent=e?.message||"Address lookup failed. Confirm the pin and enter the full address manually.";
    }
  }
  async function autocomplete(){
    if(!enabled||searchInput.dataset.ready==="yes")return;
    try{
      const p=await loadPlaces();searchInput.dataset.ready="yes";
      searchInput.addEventListener("input",()=>{
        clearTimeout(timer);const q=searchInput.value.trim();
        selectedAddress="";point=null;confirmButton.disabled=true;
        if(q.length<3){suggestions.replaceChildren();return;}
        timer=setTimeout(async()=>{
          try{
            const result=await p.AutocompleteSuggestion.fetchAutocompleteSuggestions({input:q,includedRegionCodes:["in"],...(locationBiasCenter?{locationBias:{circle:{center:locationBiasCenter,radius:18000}}}:{})});
            if(searchInput.value.trim()!==q)return;
            suggestions.replaceChildren();
            for(const item of (result.suggestions||[]).slice(0,5)){
              const prediction=item.placePrediction;if(!prediction)continue;
              const b=document.createElement("button");b.type="button";b.className="secondary";
              b.textContent=prediction.text?.toString?.()||"Suggested place";b.setAttribute("role","option");
              b.addEventListener("click",async()=>{
                try{
                  const place=prediction.toPlace();await place.fetchFields({fields:["formattedAddress","location"]});
                  if(!place.location)throw new Error("No map point was returned. Try another result or enter the address manually.");
                  point={lat:place.location.lat(),lng:place.location.lng()};
                  selectedAddress=place.formattedAddress||b.textContent;
                  searchInput.value=selectedAddress;suggestions.replaceChildren();
                  mapElement.style.display="block";void revealMap(point);
                  confirmButton.disabled=false;
                  status.textContent="Address found. Confirm to use this address and map point.";
                }catch(e){fail(e);}
              });suggestions.append(b);
            }
          }catch(e){fail(e);}
        },250);
      });
    }catch(e){fail(e);}
  }
  function setMarker(p){
    if(!map||!window.google?.maps)return;
    if(!marker){
      marker=new google.maps.Marker({map,position:p,draggable:true});
      markerDragListener=marker.addListener("dragend",e=>{
        if(!e.latLng)return;
        point={lat:e.latLng.lat(),lng:e.latLng.lng()};confirmButton.disabled=false;
        void resolvePinAddress(point);
      });
    }else{marker.setMap(map);marker.setPosition(p);}
  }
  let mapActionButton=null;
  async function revealMap(centerPoint){
    try{
      const g=await loadMaps(apiKey);const lib=await g.importLibrary("maps");await g.importLibrary("marker");
      const center=centerPoint||locationBiasCenter||{lat:20.5937,lng:78.9629};
      mapElement.hidden=false;dialog.classList.add("map-visible");dialog.style.gridTemplateRows="auto auto minmax(0,1fr) auto";
      if(!map){
        map=new lib.Map(mapElement,{center,zoom:centerPoint?16:14,mapTypeControl:false,streetViewControl:false,fullscreenControl:false,clickableIcons:false});
        map.addListener("click",e=>{
          if(!e.latLng)return;
          point={lat:e.latLng.lat(),lng:e.latLng.lng()};setMarker(point);
          confirmButton.disabled=false;void resolvePinAddress(point);
        });
      }
      google.maps.event.trigger(map,"resize");map.setCenter(center);
      if(centerPoint)setMarker(centerPoint);
      status.textContent="Move the pin if needed, review the resolved address, then confirm.";
    }catch(e){fail(e);}
  }
  async function open(){
    if(!enabled)return;
    try{
      if(beforeOpen && !(await beforeOpen())){status.textContent="Location services are currently unavailable. Enter your address manually.";return;}
      dialog.classList.remove("hidden");dialog.classList.remove("map-visible");dialog.style.gridTemplateRows="auto auto auto auto";document.body.style.overflow="hidden";
      confirmButton.disabled=true;point=null;selectedAddress="";mapElement.hidden=true;
      mapElement.style.display="none";
      if(marker){markerDragListener?.remove?.();marker.setMap(null);marker=null;markerDragListener=null;}
      if(!mapActionButton){
        mapActionButton=document.createElement("button");mapActionButton.type="button";mapActionButton.className="secondary";
        mapActionButton.textContent="Choose on map instead";
        mapActionButton.addEventListener("click",()=>{mapElement.style.display="block";void revealMap(point);});
        searchInput.parentElement.append(mapActionButton);
      }
      mapActionButton.hidden=false;
      status.textContent="Search your pickup or drop location. Select a suggested place, or choose on map instead.";
      await autocomplete();
      searchInput.focus({preventScroll:true});
    }catch(e){fail(e);}
  }
  mapButtons.forEach(button=>button?.addEventListener("click",open));closeButton?.addEventListener("click",close);
  confirmButton?.addEventListener("click",()=>{
    if(!point)return;
    if(selectedAddress)onPlaceSelected?.({...point,address:selectedAddress});
    else onPinSelected?.(point);
    close();
  });
  searchInput?.addEventListener("focus",()=>{if(enabled)void autocomplete();});
  dialog?.addEventListener("click",e=>{if(e.target===dialog)close();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!dialog.classList.contains("hidden"))close();});
  return {open, setEnabled(v){enabled=v===true;mapButtons.forEach(button=>button?.classList.toggle("hidden",!enabled));if(!enabled)close();},close};
}
