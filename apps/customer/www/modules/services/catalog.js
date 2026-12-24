import { getServiceGuide, getServiceCatalogPreview } from "./service-guides.js";

function node(tag, className, text) {
  const el=document.createElement(tag);
  if(className)el.className=className;
  if(text!==undefined)el.textContent=text;
  return el;
}

export function mountServiceCatalog({ grid, search, selection, onSelect, onContinue }) {
  if(!grid) throw new Error("Customer service grid is missing.");
  let currentCategory=null;
  let currentGuide=null;
  let available=[];
  let bookingEnabled=false;
  let selectedCategoryAllowed=false;
  grid.classList.add("tb-service-grid");
  const allButton=node("button","tb-all-services-toggle","All Services");
  allButton.type="button";
  allButton.setAttribute("aria-expanded","false");
  const exploreHeading=node("div","tb-service-explore-heading","Explore");
  allButton.addEventListener("click",()=>{
    const expanded=grid.classList.toggle("tb-service-all-open");
    allButton.setAttribute("aria-expanded",String(expanded));
    allButton.textContent=expanded?"Show featured services ↑":"▦  All Services";
  });
  grid.insertAdjacentElement("beforebegin",allButton);
  grid.insertAdjacentElement("beforebegin",exploreHeading);
  if(!document.getElementById("tb-service-catalog-styles")){
    const style=document.createElement("style");style.id="tb-service-catalog-styles";
    style.textContent=".tb-service-grid .tb-service-extra{display:none}.tb-service-grid.tb-service-all-open .tb-service-extra,.tb-service-grid.tb-service-searching .tb-service-extra{display:block}.tb-all-services-toggle{width:100%;min-height:62px;margin:0 0 15px;padding:14px 17px;text-align:left;border:1px solid rgba(85,199,255,.38);border-radius:17px;background:linear-gradient(110deg,rgba(20,91,145,.96),rgba(10,39,69,.98));color:#eaf7ff;font-weight:850;letter-spacing:.2px;box-shadow:0 12px 28px rgba(0,0,0,.2);font-size:15px}.tb-service-explore-heading{margin:0 0 10px;color:#eaf7ff;font-size:16px;font-weight:850;letter-spacing:.1px}.tb-service-grid .tb-service-card{position:relative;min-height:116px;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:3px}.tb-service-grid .tb-service-card .tb-service-icon{font-size:23px}.tb-service-grid .tb-service-card .tb-service-card-footer{margin-top:auto;padding-top:8px;font-size:10px;color:#8fcfff;font-weight:750}.tb-service-grid .tb-service-card small{min-height:30px}.tb-service-grid .tb-service-card.selected{outline:2px solid rgba(85,199,255,.65);outline-offset:1px}.tb-service-grid .tb-service-extra.hidden{display:none!important}";
    document.head.appendChild(style);
  }

  const detail=node("section","tb-service-detail hidden");
  detail.id="customerServiceDetail";
  detail.setAttribute("aria-live","polite");
  const anchor=grid.parentElement?.querySelector("#serviceSelection");
  if(anchor)anchor.insertAdjacentElement("afterend",detail);
  else grid.insertAdjacentElement("afterend",detail);

  function renderDetail(category,guide,categoryAllowed) {
    const workflowConfigured=!!category.id&&category.workflow_config&&typeof category.workflow_config==="object"&&Object.keys(category.workflow_config).length>0;
    selectedCategoryAllowed=!!categoryAllowed&&!!workflowConfigured;
    detail.replaceChildren();
    const top=node("div","tb-service-detail-top");
    top.append(node("span","tb-service-detail-icon",guide.icon));
    const heading=node("div","tb-service-detail-heading");
    heading.append(node("span","tb-kicker","SERVICE DETAILS"),node("h3","",category.name||guide.title),node("p","",guide.summary));
    top.append(heading);
    const columns=node("div","tb-service-detail-columns");
    const tasks=node("div","tb-service-detail-card");
    tasks.append(node("strong","","What this service can include"));
    const taskList=node("ul","");
    guide.tasks.forEach(item=>taskList.append(node("li","",item)));
    tasks.append(taskList);
    const ask=node("div","tb-service-detail-card");
    ask.append(node("strong","","Details to keep ready"));
    const askList=node("ul","");
    guide.ask.forEach(item=>askList.append(node("li","",item)));
    ask.append(askList);
    columns.append(tasks,ask);
    const note=node("div","tb-service-note",guide.note);
    const specific=node("div","tb-service-specific");
    const label=node("label","","Add details for this service (optional)");
    label.htmlFor="tbServiceSpecificDetails";
    const field=node("textarea","");
    field.id="tbServiceSpecificDetails";
    field.maxLength=1200;
    field.placeholder=guide.ask?.[0] ? "For example: "+guide.ask[0] : "Add quantities, condition, access or other relevant details.";
    specific.append(label,field);
    const actions=node("div","tb-service-detail-actions");
    const close=node("button","tb-button-quiet","Back to services");
    close.type="button";close.addEventListener("click",()=>{detail.classList.add("hidden");grid.querySelectorAll(".service-card").forEach(x=>x.classList.remove("selected"));currentCategory=null;currentGuide=null;selectedCategoryAllowed=false;onSelect?.(null,null);if(selection){selection.replaceChildren(node("strong","","Choose a service"),node("span","","Select a service to review its details and booking requirements."));}});
    const next=node("button","tb-button-primary",!category.id?"Not launched yet":!bookingEnabled?"Bookings are paused":!workflowConfigured?"Service setup in progress":categoryAllowed?"Continue to booking":"Not available in your area yet");
    next.type="button";next.disabled=!category.id||!bookingEnabled||!workflowConfigured||!categoryAllowed;
    next.addEventListener("click",()=>{
      if(!currentCategory||!bookingEnabled||!workflowConfigured||!selectedCategoryAllowed)return;
      onContinue?.(currentCategory,guide,field.value.trim());
      document.getElementById("bookingDraft")?.scrollIntoView({behavior:"smooth",block:"start"});
    });
    actions.append(close,next);
    detail.append(top,columns,note,specific,actions);
    detail.classList.remove("hidden");
  }

  function render(categories=[],allowedCategoryIds=new Set(),isBookingEnabled=false) {
    const previouslySelectedKey=currentCategory?(currentCategory.id||currentCategory.slug):null;
    const previousDetails=detail.querySelector("#tbServiceSpecificDetails")?.value||"";
    bookingEnabled=!!isBookingEnabled;
    const live=Array.isArray(categories)?categories:[];
    const liveSlugs=new Set(live.map(x=>x.slug).filter(Boolean));
    const preview=getServiceCatalogPreview().filter(x=>!liveSlugs.has(x.slug));
    const merged=[...live,...preview];
    const featuredOrder=["home-services","pickup-drop","hospital-assistance","government-office-assistance"];
    available=merged.sort((a,b)=>{const ai=featuredOrder.indexOf(a.slug),bi=featuredOrder.indexOf(b.slug);return (ai<0?99:ai)-(bi<0?99:bi)||String(a.name||"").localeCompare(String(b.name||""));});
    // Keep every company service visible on the Customer dashboard by default.
    grid.classList.add("tb-service-all-open");
    grid.classList.remove("tb-service-searching");
    allButton.setAttribute("aria-expanded","true");
    allButton.textContent="Show featured services ↑  ·  "+available.length;
    grid.replaceChildren();
    if(!available.length){
      const empty=node("div","tb-service-empty");
      empty.append(node("span","tb-service-empty-icon","✦"),node("strong","","Services are being prepared"),node("p","","TaskBuddy will show each service here when it is activated for your area and verified Partner coverage is ready."));
      grid.append(empty);
    }
    available.forEach((category,index)=>{
      const guide=getServiceGuide(category);
      const workflowConfigured=!!category.id&&category.workflow_config&&typeof category.workflow_config==="object"&&Object.keys(category.workflow_config).length>0;
      const card=node("button","service-card tb-service-card");
      card.type="button";
      if(index>=4)card.classList.add("tb-service-extra");
      card.dataset.service=category.name||"";
      card.dataset.categoryId=category.id||"";
      card.dataset.categoryKey=category.id||category.slug||"";
      card.dataset.slug=category.slug||"";
      card.append(
        node("span","tb-service-icon",guide.icon),
        node("strong","",category.name||guide.title),
        node("small","",category.description||guide.summary),
        node("span","tb-service-card-footer",!category.id?"Preview · Not launched":!bookingEnabled?"Bookings paused":!workflowConfigured?"Service setup in progress":allowedCategoryIds.has(category.id)?"View service details →":"Not available in your area yet")
      );
      card.addEventListener("click",()=>{
        onSelect?.(category,guide);
        currentCategory=category;
        currentGuide=guide;
        selectedCategoryAllowed=!!workflowConfigured&&allowedCategoryIds.has(category.id);
        grid.querySelectorAll(".service-card").forEach(x=>x.classList.toggle("selected",x===card));
        if(selection){selection.replaceChildren(node("strong","","Selected service"),document.createTextNode((category.name||guide.title)+" · Review the service details below."));}
        renderDetail(category,guide,selectedCategoryAllowed);
        detail.scrollIntoView({behavior:"smooth",block:"nearest"});
      });
      grid.append(card);
    });
    if(previouslySelectedKey){
      const stillAvailable=available.find(x=>(x.id||x.slug)===previouslySelectedKey);
      if(stillAvailable){
        currentCategory=stillAvailable;
        currentGuide=getServiceGuide(stillAvailable);
        const selectedCard=[...grid.querySelectorAll(".service-card")].find(card=>card.dataset.categoryKey===previouslySelectedKey);
        selectedCard?.classList.add("selected");
        renderDetail(currentCategory,currentGuide,!!stillAvailable.id&&allowedCategoryIds.has(stillAvailable.id));
        const detailField=detail.querySelector("#tbServiceSpecificDetails");
        if(detailField)detailField.value=previousDetails;
      }else{
        currentCategory=null;currentGuide=null;detail.classList.add("hidden");
      }
    }
    if(selection&&!previouslySelectedKey){
      selection.replaceChildren();
      const heading=node("strong","",bookingEnabled?"Choose a service":"Bookings are currently paused");
      const copy=node("span","",bookingEnabled?"Select a service to see its scope, required details and booking steps.":"You can review services, but new booking requests are temporarily paused.");
      selection.append(heading,copy);
    }
    if(search)filter(search.value);
    return available.filter(category=>!!category.id&&allowedCategoryIds.has(category.id)).length;
  }

  function filter(query="") {
    const q=String(query).trim().toLowerCase();
    grid.classList.toggle("tb-service-searching",!!q);
    grid.querySelectorAll(".service-card").forEach(card=>{
      const category=available.find(x=>(x.id||x.slug)===card.dataset.categoryKey);
      const guide=category?getServiceGuide(category):null;
      const haystack=[card.dataset.service,card.dataset.slug,guide?.summary,...(guide?.tasks||[])].join(" ").toLowerCase();
      card.classList.toggle("hidden",!!q&&!haystack.includes(q));
    });
  }
  search?.addEventListener("input",()=>filter(search.value));
  return { render, filter, get selectedCategory(){return currentCategory;}, get selectedGuide(){return currentGuide;} };
}
