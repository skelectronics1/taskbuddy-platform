export function mountCustomerDashboard({ dashboard, brand }) {
  if(!dashboard)return;
  dashboard.classList.add("tb-customer-dashboard");
  const heading=dashboard.querySelector(".dash-head");
  if(heading && !dashboard.querySelector(".tb-dashboard-hero")){
    const hero=document.createElement("section");
    hero.className="tb-dashboard-hero";
    const copy=document.createElement("div");
    copy.innerHTML='<span class="tb-kicker">YOUR LOCAL HELP, ONE TAP AWAY</span><h2>What can we help you with today?</h2><p>Choose a service, share the details and track your booking from request to completion.</p>';
    const orb=document.createElement("div");
    orb.className="tb-hero-orb";
    orb.setAttribute("aria-hidden","true");
    orb.innerHTML='<span>TB</span>';
    hero.append(copy,orb);
    heading.insertAdjacentElement("afterend",hero);
  }
  const searchLabel=dashboard.querySelector('label[for="serviceSearch"]');
  if(searchLabel)searchLabel.textContent="Explore services";
  const search=dashboard.querySelector("#serviceSearch");
  if(search)search.placeholder="Search cleaning, pickup, errands, driving…";

  const nav=document.getElementById("customer-bottom-nav");
  nav?.querySelectorAll("[data-customer-nav]").forEach(button=>button.addEventListener("click",()=>{
    const tab=button.dataset.customerNav;
    nav.querySelectorAll("[data-customer-nav]").forEach(item=>item.classList.toggle("active",item===button));
    if(tab==="home"){
      document.getElementById("myBookingsPanel")?.classList.add("hidden");
      document.getElementById("customerSupportPanel")?.classList.add("hidden");
      dashboard.scrollIntoView({behavior:"smooth",block:"start"});
    }else if(tab==="bookings"){
      const panel=document.getElementById("myBookingsPanel");
      if(panel?.classList.contains("hidden"))document.getElementById("myBookingsButton")?.click();
      panel?.scrollIntoView({behavior:"smooth",block:"start"});
    }else if(tab==="support"){
      const panel=document.getElementById("customerSupportPanel");
      if(panel?.classList.contains("hidden"))document.getElementById("customerSupportButton")?.click();
      panel?.scrollIntoView({behavior:"smooth",block:"start"});
    }else if(tab==="profile"){
      document.getElementById("customerWorkspace")?.scrollIntoView({behavior:"smooth",block:"start"});
    }
  }));
}
