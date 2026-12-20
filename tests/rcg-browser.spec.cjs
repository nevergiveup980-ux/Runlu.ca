const {test,expect}=require("@playwright/test");
const {pathToFileURL}=require("node:url");
const path=require("node:path");
const url=pathToFileURL(path.resolve("chat.html")).href;
test.beforeEach(async({page})=>{await page.goto(url);});
test("five languages and room title",async({page})=>{
 for(const lang of ["zh-Hans","zh-Hant","fr","es","en"]){
 await page.locator("#garden-language").selectOption(lang);
 await expect(page.locator("html")).toHaveAttribute("lang",lang);
 await page.locator('[data-room="6"]').click();
 await expect(page.locator("#conversation-title")).toHaveText(await page.locator('[data-room="6"]').innerText());
 }
});
test("room drafts and disabled posting",async({page})=>{
 await page.locator("#message").fill("hello");
 await expect(page.locator("#message-count")).toHaveText("5/1000");
 await page.locator('[data-room="6"]').click();
 await expect(page.locator("#message")).toHaveValue("");
 await page.locator('[data-room="5"]').click();
 await expect(page.locator("#message")).toHaveValue("hello");
 await expect(page.locator("#garden-compose button")).toBeDisabled();
});
test("history treats markup as text",async({page})=>{
 await page.evaluate(()=>window.RunluChatHistory.render(document.querySelector("#history"),[{id:"test",nickname:"<b>name</b>",body:"<img src=x onerror=alert(1)>",created_at:"2026-12-19T00:00:00Z"}]));
 await expect(page.locator("#history .message-body")).toHaveText("<img src=x onerror=alert(1)>");
 await expect(page.locator("#history img")).toHaveCount(0);
});
test("mobile layout fits viewport",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("homepage preserves forum and adds chat entries",async({page})=>{
 await page.goto(pathToFileURL(path.resolve("index.html")).href);
 for(const nav of [".desktop-nav","#mobileMenu"]){
  await expect(page.locator(nav+' a[href="forum.html"]')).toHaveCount(1);
  await expect(page.locator(nav+' a[href="chat.html"]')).toHaveCount(1);
 }
 await expect(page.locator('.rcg-home-entry a[href="chat.html"]')).toHaveCount(1);
 expect(await page.evaluate(()=>!!(document.querySelector(".hero").compareDocumentPosition(document.querySelector(".rcg-home-entry")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
 await page.locator(".rcg-home-entry a").click();
 await expect(page).toHaveURL(/chat\.html$/);
});
