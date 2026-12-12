// Shared by the private Founder Android app and its OTA bundle.
export async function renderBookingControls({supabase,content,moduleStatus}) {
  const el=(tag,txt,attrs={})=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
  const field=(labelText,input)=>{const wrap=el("label",labelText);wrap.style.cssText="display:grid;gap:6px;font-size:12px;color:#b4c5d5";wrap.append(input);return wrap;};
  const button=(label,handler)=>{const b=el("button",label,{type:"button"});b.style.cssText="border:0;border-radius:9px;padding:9px 12px;background:#d4ad58;color:#102b46;font-weight:800";b.addEventListener("click",handler);return b;};
  moduleStatus.textContent="Booking controls loading…";
  const [g,a,c,ac,sc]=await Promise.all([
    supabase.from("booking_control_settings").select("id,global_enabled,daily_limit").eq("id",1).maybeSingle(),
    supabase.from("service_areas").select("id,name,city,state,postal_codes,activation_status,daily_booking_limit").order("city").order("name"),
    supabase.from("service_categories").select("id,name,slug,activation_status").order("name"),
    supabase.from("booking_area_controls").select("area_id,enabled,daily_limit"),
    supabase.from("booking_area_service_controls").select("area_id,service_category_id,enabled,daily_limit")
  ]);
  for(const r of [g,a,c,ac,sc])if(r.error)throw r.error;
  const global=g.data||{global_enabled:false,daily_limit:null},areas=a.data||[],cats=c.data||[];
  const areaMap=new Map((ac.data||[]).map(x=>[x.area_id,x]));
  const serviceMap=new Map((sc.data||[]).map(x=>[x.area_id+":"+x.service_category_id,x]));
  content.replaceChildren();
  content.append(el("h3","Booking Control Centre"));
  const intro=el("p","Founder-only controls. All booking switches start OFF. Database rules independently enforce every switch and limit.");intro.className="admin-muted";content.append(intro);
  const globalBox=el("section");globalBox.className="admin-kpi";
  const globalToggle=el("input",undefined,{type:"checkbox"});globalToggle.checked=global.global_enabled;
  const globalLabel=el("label","Global new bookings ON");globalLabel.style.cssText="display:flex;gap:9px;align-items:center;font-weight:800";globalLabel.prepend(globalToggle);
  const globalLimit=el("input",undefined,{type:"number",min:"0",step:"1",placeholder:"Blank = unlimited"});globalLimit.value=global.daily_limit??"";globalLimit.style.cssText="padding:10px;border-radius:9px;background:#081a2a;color:#fff;border:1px solid #52708b";
  const globalForm=el("div");globalForm.className="admin-form";globalForm.append(globalLabel,field("Platform daily booking limit",globalLimit),button("Save Global Control",async()=>{
    const raw=globalLimit.value.trim(),limit=raw===""?null:Number(raw);if(limit!==null&&(!Number.isInteger(limit)||limit<0)){moduleStatus.textContent="Invalid global daily limit.";return;}
    const {data:{user},error:ue}=await supabase.auth.getUser();if(ue||!user)throw new Error("Admin session not verified.");
    const {error}=await supabase.from("booking_control_settings").upsert({id:1,global_enabled:globalToggle.checked,daily_limit:limit,updated_by:user.id},{onConflict:"id"});
    if(error)throw error;moduleStatus.textContent="Global booking control saved.";await renderBookingControls({supabase,content,moduleStatus});
  }));globalBox.append(globalForm);
  const note=el("p","Emergency Global OFF blocks all new booking inserts immediately. Existing bookings are never cancelled by this switch.");note.className="admin-muted";globalBox.append(note);content.append(globalBox);
  content.append(el("h4","Area-wise controls"));
  if(!areas.length){const empty=el("p","No areas exist yet. Add an area in the Areas module.");empty.className="admin-muted";content.append(empty);}
  for(const area of areas){
    const card=el("section");card.className="admin-kpi";card.style.margin="12px 0";
    const heading=el("h4",area.name+" · "+area.city);heading.style.margin="0 0 5px";card.append(heading);
    const meta=el("p",area.state+" · PIN: "+(area.postal_codes||[]).join(", ")+" · Coverage: "+area.activation_status);meta.className="admin-muted";card.append(meta);
    const ctl=areaMap.get(area.id)||{enabled:false,daily_limit:null};
    const coverage=el("select");coverage.style.cssText="padding:9px;border-radius:8px;background:#081a2a;color:#fff;border:1px solid #52708b";for(const [v,t] of [["draft","Draft / unavailable"],["active","Active"]]){const o=el("option",t,{value:v});coverage.append(o);}coverage.value=area.activation_status;
    const enabled=el("input",undefined,{type:"checkbox"});enabled.checked=ctl.enabled;
    const enabledLabel=el("label","Area bookings ON");enabledLabel.style.cssText="display:flex;align-items:center;gap:7px;font-size:12px";enabledLabel.prepend(enabled);
    const limit=el("input",undefined,{type:"number",min:"0",step:"1"});limit.value=ctl.daily_limit??area.daily_booking_limit??0;limit.style.cssText="padding:9px;border-radius:8px;background:#081a2a;color:#fff;border:1px solid #52708b;width:110px";
    const row=el("div");row.style.cssText="display:flex;gap:10px;align-items:end;flex-wrap:wrap";row.append(field("Area activation",coverage),enabledLabel,field("Daily limit",limit));
    row.append(button("Save Area",async()=>{
      const raw=limit.value.trim(),n=raw===""?null:Number(raw);if(n!==null&&(!Number.isInteger(n)||n<0)){moduleStatus.textContent="Invalid area daily limit.";return;}
      const {data:{user},error:ue}=await supabase.auth.getUser();if(ue||!user)throw new Error("Admin session not verified.");
      const {error:e1}=await supabase.from("service_areas").update({activation_status:coverage.value,daily_booking_limit:n??0}).eq("id",area.id);if(e1)throw e1;
      const {error:e2}=await supabase.from("booking_area_controls").upsert({area_id:area.id,enabled:enabled.checked,daily_limit:n,updated_by:user.id},{onConflict:"area_id"});if(e2)throw e2;
      moduleStatus.textContent="Area controls saved.";await renderBookingControls({supabase,content,moduleStatus});
    }));card.append(row);
    const services=el("div");services.style.marginTop="14px";services.append(el("h5","Services in this area"));
    for(const cat of cats){
      const key=area.id+":"+cat.id,sv=serviceMap.get(key)||{enabled:false,daily_limit:null};
      const line=el("div");line.style.cssText="display:flex;gap:9px;align-items:center;flex-wrap:wrap;border-top:1px solid #29455e;padding:8px 0";
      const name=el("span",cat.name+" ("+cat.activation_status+")");name.style.cssText="flex:1;min-width:130px;font-size:12px;font-weight:700";
      const on=el("input",undefined,{type:"checkbox"});on.checked=sv.enabled;
      const onLabel=el("label","Service ON");onLabel.style.cssText="display:flex;align-items:center;gap:5px;font-size:11px";onLabel.prepend(on);
      const cap=el("input",undefined,{type:"number",min:"0",step:"1",placeholder:"No extra cap"});cap.value=sv.daily_limit??"";cap.style.cssText="width:105px;padding:8px;border-radius:8px;background:#081a2a;color:#fff;border:1px solid #52708b";
      line.append(name,onLabel,cap,button("Save",async()=>{
        const raw=cap.value.trim(),n=raw===""?null:Number(raw);if(n!==null&&(!Number.isInteger(n)||n<0)){moduleStatus.textContent="Invalid service daily limit.";return;}
        const {data:{user},error:ue}=await supabase.auth.getUser();if(ue||!user)throw new Error("Admin session not verified.");
        const {error}=await supabase.from("booking_area_service_controls").upsert({area_id:area.id,service_category_id:cat.id,enabled:on.checked,daily_limit:n,updated_by:user.id},{onConflict:"area_id,service_category_id"});
        if(error)throw error;moduleStatus.textContent="Area-wise service control saved.";await renderBookingControls({supabase,content,moduleStatus});
      }));
      services.append(line);
    }
    card.append(services);content.append(card);
  }
  content.append(el("h4","Service activation"));
  for(const cat of cats){
    const line=el("div");line.style.cssText="display:flex;justify-content:space-between;gap:10px;align-items:center;padding:9px 0;border-top:1px solid #29455e";
    line.append(el("strong",cat.name));
    const state=el("select");state.style.cssText="padding:8px;border-radius:8px;background:#081a2a;color:#fff;border:1px solid #52708b";
    for(const [v,t] of [["draft","Draft / OFF"],["active","Active"]])state.append(el("option",t,{value:v}));
    state.value=cat.activation_status;state.addEventListener("change",async()=>{const {error}=await supabase.from("service_categories").update({activation_status:state.value}).eq("id",cat.id);if(error)throw error;moduleStatus.textContent="Service activation updated.";await renderBookingControls({supabase,content,moduleStatus});});
    line.append(state);content.append(line);
  }
  moduleStatus.textContent="Booking controls loaded · Global, "+areas.length+" areas, "+cats.length+" services.";
}
