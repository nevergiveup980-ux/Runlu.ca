const {test,expect}=require("@playwright/test");
const fs=require("node:fs");
const source=fs.readFileSync("core/rcg-moderation-panel.js","utf8");
test.beforeEach(async({page})=>{
 await page.setContent('<main id="panel"></main>');
 await page.addScriptTag({type:"module",content:source.replace("export function","function")+`
 window.calls=[];window.approve=false;window.fail=false;
 window.panel=mountModerationPanel(document.querySelector("#panel"),{
 confirmAction:async()=>window.approve,
 request:async data=>{window.calls.push(data);if(data.action==="queue")return {rows:[{report_id:"r1",message_id:"m1",reason:"spam",body:"<img src=x onerror=alert(1)>",reported_at:"2026-12-20"}]};if(window.fail)throw Error("private");return {changed:true};}
 });
 `});
 await page.getByRole("button",{name:"Refresh"}).click();
});
test("renders untrusted content as text and requires reason and confirmation",async({page})=>{
 await expect(page.locator("article")).toContainText("<img src=x onerror=alert(1)>");
 await expect(page.locator("article img")).toHaveCount(0);
 await page.getByRole("button",{name:"Remove",exact:true}).click();
 await expect(page.getByRole("status")).toHaveText("Enter a moderation reason.");
 await page.getByRole("textbox").fill("Verified spam");
 await page.getByRole("button",{name:"Remove",exact:true}).click();
 expect(await page.evaluate(()=>window.calls.length)).toBe(1);
 await page.evaluate(()=>window.approve=true);
 await page.getByRole("button",{name:"Remove",exact:true}).click();
 await expect(page.locator("article")).toHaveCount(0);
 expect(await page.evaluate(()=>window.calls[1])).toEqual({action:"resolve",report:"r1",decision:"remove",reason:"Verified spam"});
});
test("failed operation preserves report and disposal removes panel",async({page})=>{
 await page.evaluate(()=>{window.approve=true;window.fail=true;});
 await page.getByRole("textbox").fill("Verified spam");
 await page.getByRole("button",{name:"Block",exact:true}).click();
 await expect(page.getByRole("status")).toHaveText("Action failed. Refresh before retrying.");
 await expect(page.locator("article")).toHaveCount(1);
 await page.evaluate(()=>window.panel.dispose());
 await expect(page.locator("#panel section")).toHaveCount(0);
});
