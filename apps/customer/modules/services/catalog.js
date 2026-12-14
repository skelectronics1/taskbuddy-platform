import { getServiceGuide } from "./service-guides.js";

function node(tag, className, text) {
  const el=document.createElement(tag);
  if(className)el.className=className;
  if(text!==undefined)el.textContent=text;
  return el;
}

export function mountServiceCatalog({ grid, search, selection, onContinue }) {
  if(!grid) throw new Error("Customer service grid is missing.");
  let currentCategory=null;
  let currentGuide=null;
  let available=[];
  let bookingEnabled=false;

  const detail=node("section","tb-service-detail hidden");
  detail.id="customerServiceDetail";
  detail.setAttribute("aria-live","polite");
  const anchor=grid.parentElement?.querySelector("#serviceSelection");
  if(anchor)anchor.insertAdjacentElement("afterend",detail);
  else grid.insertAdjacentElement("afterend",detail);

  function renderDetail(category,guide) {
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
    const actions=node("div","tb-service-detail-actions");
    const close=node("button","tb-button-quiet","Back to services");
    close.type="button";close.addEventListener("click",()=>{detail.classList.add("hidden");grid.querySelectorAll(".service-card").forEach(x=>x.classList.remove("selected"));currentCategory=null;});
    const next=node("button","tb-button-primary",bookingEnabled?"Continue to booking":"Bookings are paused");
    next.type="button";next.disabled=!bookingEnabled;
    next.addEventListener("click",()=>{if(!currentCategory||!bookingEnabled)return;onContinue?.(currentCategory,guide);document.getElementById("bookingDraft")?.scrollIntoView({behavior:"smooth",block:"start"});});
    actions.append(close,next);
    detail.append(top,columns,note,actions);
    detail.classList.remove("hidden");
  }

  function render(categories=[],allowedCategoryIds=new Set(),isBookingEnabled=false) {
    bookingEnabled=!!isBookingEnabled;
    available=(categories||[]).filter(category=>allowedCategoryIds.has(category.id));
    grid.replaceChildren();
    available.forEach(category=>{
      const guide=getServiceGuide(category);
      const card=node("button","service-card tb-service-card");
      card.type="button";
      card.dataset.service=category.name||"";
      card.dataset.categoryId=category.id;
      card.dataset.slug=category.slug||"";
      const icon=node("span","tb-service-icon",guide.icon);
      const title=node("strong","",category.name||guide.title);
      const description=node("small","",category.description||guide.summary);
      const footer=node("span","tb-service-card-footer",bookingEnabled?"View service details →":"Currently unavailable");
      card.append(icon,title,description,footer);
      card.addEventListener("click",()=>{
        currentCategory=category;
        currentGuide=guide;
        grid.querySelectorAll(".service-card").forEach(x=>x.classList.toggle("selected",x===card));
        if(selection){selection.replaceChildren(node("strong","","Selected service"),document.createTextNode((category.name||guide.title)+" · Review the service details below."));}
        renderDetail(category,guide);
        detail.scrollIntoView({behavior:"smooth",block:"nearest"});
      });
      grid.append(card);
    });
    if(selection){
      selection.replaceChildren();
      const heading=node("strong","",bookingEnabled?"Choose a service":"Bookings are currently paused");
      const copy=node("span","",bookingEnabled?"Select a service to see its scope, required details and booking steps.":"You can review services, but new booking requests are temporarily paused.");
      selection.append(heading,copy);
    }
    if(search)filter(search.value);
    return available.length;
  }

  function filter(query="") {
    const q=String(query).trim().toLowerCase();
    grid.querySelectorAll(".service-card").forEach(card=>{
      const category=available.find(x=>x.id===card.dataset.categoryId);
      const guide=category?getServiceGuide(category):null;
      const haystack=[card.dataset.service,card.dataset.slug,guide?.summary,...(guide?.tasks||[])].join(" ").toLowerCase();
      card.classList.toggle("hidden",!!q&&!haystack.includes(q));
    });
  }
  search?.addEventListener("input",()=>filter(search.value));
  return { render, filter, get selectedCategory(){return currentCategory;}, get selectedGuide(){return currentGuide;} };
}
