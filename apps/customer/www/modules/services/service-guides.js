const GUIDE_LIBRARY = [
  { keys:["home","clean","cleaning"], icon:"🏠", title:"Home Services", summary:"Household help with a clear task scope before a Partner is assigned.", tasks:["Home cleaning and routine upkeep","Basic household assistance","Carrying, arranging and other permitted household help"], ask:["Which rooms or items need attention?","Approximate size, quantity and condition","Floor, lift and access details"], note:"For cleaning, the Customer supplies all cleaning materials, tools and consumables. Furniture assembly/installation is not part of this launch catalogue. Scope and price are confirmed before work starts." },
  { keys:["hospital","medical"], icon:"🏥", title:"Hospital Assistance", summary:"Non-medical help for hospital visits and everyday coordination.", tasks:["Queue and counter assistance where permitted","Document collection or submission where permitted","Accompanying and routine non-medical assistance"], ask:["Hospital name and department/counter","What assistance is needed?","Visit date, time and accessibility needs"], note:"TaskBuddy Partners do not provide medical advice, treatment, nursing or emergency medical services." },
  { keys:["government","official","office"], icon:"🏛️", title:"Official & Office Errands", summary:"Practical in-person assistance for permitted office and government tasks.", tasks:["Queue and counter assistance","Document submission or collection where permitted","Routine office and business errands"], ask:["Office name and exact task","Documents or items involved (do not share sensitive originals unnecessarily)","Deadline and expected visit duration"], note:"Banking transactions, handling passwords/PINs and restricted or legally regulated work are not supported." },
  { keys:["document","form","paper"], icon:"📄", title:"Document & Form Assistance", summary:"Help preparing, organizing or submitting ordinary documents and forms.", tasks:["Form-filling assistance using Customer-provided information","Document sorting and photocopy coordination","Permitted submission or collection"], ask:["Form or document type","Number of pages/forms","Whether the Customer will review and approve before submission"], note:"The Customer remains responsible for the accuracy of information and final approval. Never share OTPs, passwords or account PINs." },
  { keys:["business","professional"], icon:"💼", title:"Office & Business Assistance", summary:"Flexible support for permitted day-to-day business errands.", tasks:["Office pickup and drop","Queue, collection and delivery tasks","Basic on-site assistance"], ask:["Business location and task objective","Items/documents and quantity","Access instructions and deadline"], note:"Restricted financial, banking and legally regulated activities are excluded." },
  { keys:["pickup","drop","delivery","parcel"], icon:"📦", title:"Pickup & Drop", summary:"A local Partner collects and delivers an eligible item.", tasks:["Document and parcel pickup/drop","Small-item local delivery","Proof-of-pickup and delivery coordination"], ask:["Pickup and drop addresses","Item photos, dimensions and approximate weight","Fragile, valuable or special handling instructions"], note:"Launch deliveries are limited to eligible Partner cycles/two-wheelers and safe carrying capacity. Oversized, prohibited or unsafe items are not accepted." },
  { keys:["senior","elder"], icon:"🤝", title:"Senior Citizen Assistance", summary:"Respectful, non-medical everyday support at home or during permitted errands.", tasks:["Routine errands and accompaniment","Basic household help","Pickup/drop and queue assistance"], ask:["Type of assistance and preferred schedule","Mobility/accessibility considerations","Emergency contact details only where necessary"], note:"This is not medical, nursing or emergency care. The Customer should describe any support boundaries clearly." },
  { keys:["pet","animal"], icon:"🐾", title:"Pet Care", summary:"Opt-in routine pet support for everyday needs.", tasks:["Walking","Feeding and fresh water","Routine care instructions provided by the owner"], ask:["Pet type, size and temperament","Walking duration or feeding routine","Leash, food and safety instructions"], note:"The owner supplies food, leash and required items. Medical treatment and veterinary procedures are not included." },
  { keys:["driving","drive","driver","vehicle"], icon:"🚗", title:"Driving Assistance", summary:"A verified Partner driver operates the Customer's own vehicle.", tasks:["Customer-owned car or two-wheeler driving","Hourly, half-day or full-day requests where available","Additional time confirmed before extension"], ask:["Vehicle type and transmission","Pickup location, destination and schedule","Licence/vehicle requirements and duration"], note:"The Customer provides the vehicle. Partner licence eligibility must match the vehicle type." },
  { keys:["shift","moving","relocation"], icon:"📦", title:"Home Shifting", summary:"Plan household moving help with item scope and access details.", tasks:["Packing/handling assistance as agreed","Carrying and loading/unloading help","Placement and arranging at destination"], ask:["Photos/video and item list","Floor, lift, stairs and distance","Heavy, fragile or bulky items"], note:"The Customer arranges and pays for the truck/tempo. Final scope and price depend on verified items and access conditions." },
  { keys:["errand","personal","other","task"], icon:"✨", title:"Everyday Personal Tasks", summary:"Describe a permitted everyday task and let TaskBuddy check eligibility.", tasks:["General household assistance","Queue and collection errands","Carrying, parcel and routine assistance"], ask:["Exact task and expected result","Location, quantity and timing","Any safety or access constraints"], note:"Some tasks require specialist documents or are not supported. TaskBuddy confirms eligibility before acceptance." }
];

export function getServiceGuide(category={}) {
  const key = [category.slug, category.name].filter(Boolean).join(" ").toLowerCase().replace(/[_-]+/g," ");
  const matches=GUIDE_LIBRARY.flatMap(item=>item.keys.map(token=>({item,token}))).filter(match=>key.includes(match.token)).sort((a,b)=>b.token.length-a.token.length);
  const guide = matches[0]?.item;
  return guide || {
    icon:"✨",
    title:category.name || "TaskBuddy Service",
    summary:category.description || "Tell us what you need. TaskBuddy will check service coverage and Partner eligibility.",
    tasks:["Describe the exact work required","Add quantity, condition and access details","Review the scope before confirming"],
    ask:["What result do you expect?","Where and when is the service needed?","Are there any special safety or access requirements?"],
    note:"TaskBuddy confirms availability, Partner eligibility and final scope before work begins."
  };
}

export function getServiceCatalogPreview() {
  return [
    {id:null,slug:"home-services",name:"Home Services",description:"Basic household and home assistance. Scope and price are confirmed before launch."},
    {id:null,slug:"home-shifting",name:"Home Shifting",description:"Moving assistance with item, floor, lift and vehicle scope checks. Not launched yet."},
    {id:null,slug:"pet-care",name:"Pet Care",description:"Opt-in routine walking, feeding and care support. Not launched yet."},
    {id:null,slug:"driving",name:"Driving Assistance",description:"A verified Partner drives the Customer's own vehicle. Not launched yet."},
    {id:null,slug:"hospital-assistance",name:"Hospital Assistance",description:"Non-medical assistance and support only; no diagnosis or clinical treatment."},
    {id:null,slug:"government-office-assistance",name:"Government Office Assistance",description:"Permitted official-office assistance. Bank-related work is excluded."},
    {id:null,slug:"document-form-assistance",name:"Document & Form Assistance",description:"Permitted document and form assistance; no legal or financial representation."},
    {id:null,slug:"office-business-assistance",name:"Office & Business Assistance",description:"Permitted office and business errands; bank-related work is excluded."},
    {id:null,slug:"pickup-drop",name:"Pickup & Drop",description:"Cycle or two-wheeler delivery only, subject to item and capacity checks."},
    {id:null,slug:"senior-citizen-assistance",name:"Senior Citizen Assistance",description:"Everyday non-medical assistance for senior citizens."},
    {id:null,slug:"other-personal-tasks",name:"Other Personal Tasks",description:"Only lawful, safe and explicitly approved personal tasks."}
  ];
}
