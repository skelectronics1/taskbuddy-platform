const STYLE_ID = "taskbuddy-customer-home-map-first";
const STYLE = `
.tb-map-first-home{position:relative;display:grid;gap:14px;margin:12px 0 18px;padding:17px;border:1px solid rgba(85,166,220,.34);border-radius:24px;background:radial-gradient(circle at 92% 0%,rgba(49,151,218,.24),transparent 42%),linear-gradient(145deg,#102f4e,#071b31 78%);box-shadow:0 18px 42px rgba(1,16,31,.28),inset 0 1px rgba(255,255,255,.1);overflow:hidden;isolation:isolate}
.tb-map-first-home:before{content:"";position:absolute;inset:auto -35px -80px auto;width:190px;height:190px;border:1px solid rgba(91,190,242,.16);border-radius:50%;box-shadow:0 0 0 22px rgba(91,190,242,.035),0 0 0 46px rgba(91,190,242,.025);pointer-events:none;z-index:-1}
.tb-map-first-top{display:flex;align-items:center;gap:11px}
.tb-map-first-mark{display:grid;place-items:center;flex:0 0 42px;height:42px;border:1px solid rgba(105,197,248,.34);border-radius:14px;background:linear-gradient(145deg,#1a6597,#103653);color:#ffe09a;font-size:21px;box-shadow:0 9px 22px #00132666}
.tb-map-first-copy{min-width:0;display:grid;gap:3px}
.tb-map-first-kicker{font-size:9px;font-weight:900;letter-spacing:1.25px;color:#8ccdf1}
.tb-map-first-copy strong{font-size:16px;line-height:1.2;color:#f5fbff;overflow-wrap:anywhere}
.tb-map-first-copy small{font-size:11px;line-height:1.4;color:#b6cde0}
.tb-map-first-search{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center}
.tb-map-first-search label{grid-column:1/-1;margin:0;color:#d9eafa;font-size:11px;font-weight:750}
.tb-map-first-search input{min-width:0;height:48px;margin:0;padding:0 13px;border:1px solid rgba(147,199,231,.32)!important;border-radius:13px!important;background:rgba(3,17,31,.72)!important;color:#f6fbff!important}
.tb-map-first-search button{width:auto;min-width:82px;min-height:46px;margin:0;padding:9px 13px;white-space:nowrap}
.tb-map-first-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.tb-map-first-actions button{width:100%;min-height:42px;margin:0;padding:9px 10px;font-size:11px}
.tb-map-first-actions #customerOpenHomeMap{grid-column:1/-1}
.tb-map-first-home .tb-location-permission{margin:0;color:#a9c3d8;font-size:10px}
.tb-map-first-home .tb-location-heading{padding-top:11px;border-top:1px solid rgba(153,203,235,.18)}
.tb-map-first-home .tb-location-heading .tb-location-pin{background:rgba(68,148,197,.18);border:1px solid rgba(125,193,231,.24);box-shadow:none}
.tb-map-first-home .tb-location-heading strong{color:#fff}
.tb-map-first-home .tb-location-heading small{color:#a9c3d8}
.tb-customer-dashboard .tb-market-hero,.tb-customer-dashboard .tb-dashboard-hero{display:none!important}
.tb-customer-dashboard .tb-section-heading{margin-top:22px}
.tb-customer-dashboard .service-grid{animation:tbMapFirstRise .42s ease both}
@keyframes tbMapFirstRise{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:translateY(0)}}
@media(max-width:360px){.tb-map-first-home{padding:14px;border-radius:20px}.tb-map-first-search{grid-template-columns:1fr}.tb-map-first-search button{width:100%}.tb-map-first-actions{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.tb-customer-dashboard .service-grid{animation:none!important}}
`;

function installStyles(){
  if(document.getElementById(STYLE_ID))return;
  const style=document.createElement("style");style.id=STYLE_ID;style.textContent=STYLE;document.head.append(style);
}

export function mountCustomerDashboard({ dashboard }) {
  if(!dashboard)return;
  dashboard.classList.add("tb-customer-dashboard");
  installStyles();

  const locationCard=dashboard.querySelector(".tb-home-location");
  if(locationCard&&!locationCard.classList.contains("tb-map-first-home")){
    locationCard.classList.add("tb-map-first-home");
    const heading=locationCard.querySelector(".tb-location-heading");
    const actions=locationCard.querySelector(".tb-location-actions");
    const manual=locationCard.querySelector(".tb-location-manual");
    const permission=locationCard.querySelector("#customerLocationPermission");
    const current=locationCard.querySelector("#customerUseHomeLocation");
    const map=locationCard.querySelector("#customerPickMap");
    const fullMap=locationCard.querySelector("#customerOpenHomeMap");
    const address=locationCard.querySelector("#customerHomeAddress");
    const setAddress=locationCard.querySelector("#customerSetHomeAddress");

    const top=document.createElement("div");top.className="tb-map-first-top";
    const mark=document.createElement("span");mark.className="tb-map-first-mark";mark.setAttribute("aria-hidden","true");mark.textContent="⌖";
    const copy=document.createElement("div");copy.className="tb-map-first-copy";
    copy.innerHTML='<span class="tb-map-first-kicker">TASKBUDDY · LOCATION FIRST</span><strong>Where do you need help?</strong><small>Search your area or choose the exact point on the in-app map.</small>';
    top.append(mark,copy);

    const search=document.createElement("div");search.className="tb-map-first-search";
    const label=document.createElement("label");label.htmlFor="customerHomeAddress";label.textContent="Pickup / service location";
    if(address){address.placeholder="Search area, street, building or landmark";address.setAttribute("aria-label","Search pickup or service location");}
    if(setAddress){setAddress.textContent="Set";setAddress.setAttribute("aria-label","Set typed service address");}
    if(address&&setAddress){search.append(label,address,setAddress);}

    const actionRow=document.createElement("div");actionRow.className="tb-map-first-actions";
    if(map){map.textContent="Search on map";map.setAttribute("aria-label","Search a place on the in-app map");actionRow.append(map);}
    if(current){current.textContent="◎ Use current location";actionRow.append(current);}
    if(fullMap){fullMap.textContent="Open full map";fullMap.classList.add("secondary");actionRow.append(fullMap);}

    const selected=heading;
    locationCard.replaceChildren(top,search,actionRow);
    if(selected)locationCard.append(selected);
    if(permission)locationCard.append(permission);
  }

  const heading=dashboard.querySelector(".dash-head");
  if(heading){
    const eyebrow=heading.querySelector(".eyebrow");if(eyebrow)eyebrow.textContent="YOUR TASKBUDDY HOME";
    const title=heading.querySelector("h2");if(title)title.textContent="Everyday help, close to home";
    const subtitle=heading.querySelector("p");if(subtitle)subtitle.textContent="Choose a trusted service after setting your service location.";
  }
  // Keep the legacy hero node for backward-compatible smoke selectors; CSS hides it in the map-first composition.
  dashboard.querySelector(".tb-dashboard-hero")?.remove();

  const searchLabel=dashboard.querySelector('label[for="serviceSearch"]');
  if(searchLabel)searchLabel.textContent="Find the right service";
  const serviceSearch=dashboard.querySelector("#serviceSearch");
  if(serviceSearch)serviceSearch.placeholder="Search cleaning, pickup, errands, driving…";

  const explore=document.getElementById("tbExploreServices");
  explore?.remove();
}
