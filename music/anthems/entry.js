(()=>{
  "use strict";
  if(!window.RUNLUAnthemGate?.validate(window.RUNLUAnthemRelease))return;
  document.querySelectorAll("[data-anthem-entry]").forEach(link=>{
    link.hidden=false;
    link.style.removeProperty("display");
    const container=link.closest("[data-anthem-entry-container]");
    if(container)container.hidden=false;
  });
})();
