const DEFAULT_CENTER = { lat: 25.5941, lng: 85.1376 };

let mapsLoader;
function configuredMapsKey() {
  const meta = document.querySelector('meta[name="taskbuddy-google-maps-key"]');
  return String(window.TASKBUDDY_GOOGLE_MAPS_API_KEY || meta?.content || "").trim();
}

export async function loadTaskBuddyGoogleMaps(apiKey = configuredMapsKey()) {
  if (!apiKey) throw new Error("Google Maps browser key is not configured. Add a referrer-restricted Maps JavaScript API key before enabling Maps.");
  if (window.google?.maps?.importLibrary) return window.google.maps;
  if (!mapsLoader) {
    mapsLoader = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-taskbuddy-google-maps]');
      if (existing) {
        existing.addEventListener("load", () => resolve(window.google.maps), { once: true });
        existing.addEventListener("error", () => reject(new Error("Google Maps could not be loaded.")), { once: true });
        return;
      }
      const script = document.createElement("script");
      script.dataset.taskbuddyGoogleMaps = "1";
      script.async = true;
      script.defer = true;
      script.src = "https://maps.googleapis.com/maps/api/js?key=" + encodeURIComponent(apiKey) + "&v=weekly&libraries=places&loading=async";
      script.onload = () => window.google?.maps?.importLibrary
        ? resolve(window.google.maps)
        : reject(new Error("Google Maps loaded without its JavaScript API."));
      script.onerror = () => reject(new Error("Google Maps could not be loaded. Check API enablement, billing and key restrictions."));
      document.head.append(script);
    });
  }
  return mapsLoader;
}

export async function mountTaskBuddyAddressMap({ mapElement, autocompleteHost, addressInput, onLocationChange, apiKey } = {}) {
  if (!mapElement || !addressInput) throw new Error("The address map is missing required page elements.");
  const maps = await loadTaskBuddyGoogleMaps(apiKey);
  const [{ Map }, { PlaceAutocompleteElement }] = await Promise.all([
    maps.importLibrary("maps"),
    maps.importLibrary("places")
  ]);
  mapElement.hidden = false;
  mapElement.style.minHeight = "260px";
  mapElement.style.height = "260px";
  const map = new Map(mapElement, {
    center: DEFAULT_CENTER,
    zoom: 12,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: true,
    clickableIcons: false
  });
  let marker = null;
  let lastAddress = "";
  const emit = (latLng, source, address = "") => {
    const lat = typeof latLng.lat === "function" ? latLng.lat() : latLng.lat;
    const lng = typeof latLng.lng === "function" ? latLng.lng() : latLng.lng;
    const position = { lat: Number(lat), lng: Number(lng) };
    if (!Number.isFinite(position.lat) || !Number.isFinite(position.lng)) return;
    if (marker) marker.setPosition(position);
    else {
      marker = new maps.Marker({ map, position, draggable: true });
      marker.addListener("dragend", event => emit(event.latLng, "google_map_pin"));
    }
    map.panTo(position);
    if (address) { addressInput.value = address; lastAddress = address; }
    onLocationChange?.({ ...position, source, address: address || lastAddress });
  };
  const geocoder = new maps.Geocoder();
  map.addListener("click", async event => {
    if (!event.latLng) return;
    emit(event.latLng, "google_map_pin");
    try {
      const result = await geocoder.geocode({ location: event.latLng });
      const address = result.results?.[0]?.formatted_address || "";
      if (address) emit(event.latLng, "google_map_pin", address);
    } catch (_) {}
  });
  if (autocompleteHost) {
    autocompleteHost.replaceChildren();
    const autocomplete = new PlaceAutocompleteElement({ includedRegionCodes: ["in"] });
    autocomplete.setAttribute("aria-label", "Search service address");
    autocomplete.style.width = "100%";
    autocompleteHost.append(autocomplete);
    autocomplete.addEventListener("gmp-select", async event => {
      try {
        const place = event.placePrediction.toPlace();
        await place.fetchFields({ fields: ["formattedAddress", "location", "displayName"] });
        if (!place.location) throw new Error("Selected place did not include a map location.");
        emit(place.location, "google_places", place.formattedAddress || place.displayName || "");
        map.setZoom(16);
      } catch (error) {
        console.warn("[TaskBuddy Maps] Place selection failed", error);
      }
    });
  }
  addressInput.addEventListener("change", async () => {
    const address = addressInput.value.trim();
    if (!address || address === lastAddress) return;
    try {
      const result = await geocoder.geocode({ address, componentRestrictions: { country: "IN" } });
      const location = result.results?.[0]?.geometry?.location;
      if (location) emit(location, "address_geocode", result.results[0].formatted_address || address);
    } catch (_) {}
  });
  return {
    setPosition(lat, lng, source = "gps") { emit({ lat: Number(lat), lng: Number(lng) }, source); map.setZoom(16); },
    destroy() { mapElement.replaceChildren(); mapElement.hidden = true; }
  };
}

export function buildGoogleMapsDirectionsUrl(destination) {
  return "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(String(destination || "").trim());
}

export function buildGoogleMapsSearchUrl(destination) {
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(String(destination || "").trim());
}
