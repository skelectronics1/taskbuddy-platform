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

  const detail=node("section","tb-service-detail hidden");
  detail.id="customerServiceDetail";
  detail.setAttribute("aria-live","polite");
  const anchor=grid.parentElement?.querySelector("#serviceSelection");
  if(anchor)anchor.insertAdjacentElement("afterend",detail);
  else grid.insertAdjacentElement("afterend",detail);

  function renderDetail(category,guide,categoryAllowed) {
    selectedCategoryAllowed=!!categoryAllowed;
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
    const next=node("button","tb-button-primary",!category.id?"Not launched yet":!bookingEnabled?"Bookings are paused":categoryAllowed?"Continue to booking":"Not available in your area yet");
    next.type="button";next.disabled=!category.id||!bookingEnabled||!categoryAllowed;
    next.addEventListener("click",()=>{
      if(!currentCategory||!bookingEnabled||!selectedCategoryAllowed)return;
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
    available=(categories?.length ? categories : getServiceCatalogPreview());
    grid.replaceChildren();
    if(!available.length){
      const empty=node("div","tb-service-empty");
      empty.append(node("span","tb-service-empty-icon","✦"),node("strong","","Services are being prepared"),node("p","","TaskBuddy will show each service here when it is activated for your area and verified Partner coverage is ready."));
      grid.append(empty);
    }
    available.forEach(category=>{
      const guide=getServiceGuide(category);
      const card=node("button","service-card tb-service-card");
      card.type="button";
      card.dataset.service=category.name||"";
      card.dataset.categoryId=category.id||"";
      card.dataset.categoryKey=category.id||category.slug||"";
      card.dataset.slug=category.slug||"";
      card.append(
        node("span","tb-service-icon",guide.icon),
        node("strong","",category.name||guide.title),
        node("small","",category.description||guide.summary),
        node("span","tb-service-card-footer",!category.id?"Preview · Not launched":bookingEnabled&&allowedCategoryIds.has(category.id)?"View service details →":bookingEnabled?"Not available in your area yet":"Bookings paused")
      );
      card.addEventListener("click",()=>{
        onSelect?.(category,guide);
        currentCategory=category;
        currentGuide=guide;
        selectedCategoryAllowed=allowedCategoryIds.has(category.id);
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
