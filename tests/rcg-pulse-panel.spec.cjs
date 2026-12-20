const {test,expect}=require("@playwright/test");
const fs=require("node:fs");
test("private pulse mount denies unauthorized users and isolates capabilities",async({page})=>{
 await page.setContent("<main></main>");
 const sources=["rcg-capacity.js","rcg-capacity-panel.js","rcg-moderation-panel.js","rcg-pulse-panel.js"].map(name=>fs.readFileSync("core/"+name,"utf8").replace(/^import .*;\s*$/gm,"").replace(/export (async function|function)/g,"$1"));
 await page.addScriptTag({content:sources.join("\n")+"\nwindow.mountPulse=mountChatGardenPulse;"});
 const result=await page.evaluate(async()=>{
  const root=document.querySelector("main");let capacity=0,moderation=0;
  const requestCapacity=async()=>{capacity++;return {snapshot:null};};
  const requestModeration=async()=>{moderation++;return {rows:[]};};
  const mount=access=>window.mountPulse(root,{verifyAccess:async()=>access,requestCapacity,requestModeration});
  let denied=false;try{await mount({privatePulse:false,capacity:true,moderation:true});}catch{denied=true;}
  const deniedClean=denied&&root.children.length===0&&capacity===0&&moderation===0;
  const a=await mount({privatePulse:true,capacity:true,moderation:false});
  const capacityOnly=capacity===1&&moderation===0&&root.textContent.includes("Capacity")&&!root.textContent.includes("Moderation");
  a.dispose();
  const b=await mount({privatePulse:true,capacity:false,moderation:true});
  const moderationOnly=capacity===1&&moderation===1&&root.textContent.includes("Moderation")&&!root.textContent.includes("Capacity");
  b.dispose();
  return {deniedClean,capacityOnly,moderationOnly,disposed:root.children.length===0};
 });
 expect(result).toEqual({deniedClean:true,capacityOnly:true,moderationOnly:true,disposed:true});
});
