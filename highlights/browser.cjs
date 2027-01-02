// Exercise the actual component with the runner's Chrome and only local resources.
const {execFile}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const assert=require('node:assert/strict');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const page=read('index.html');
const block=page.match(/<section id="new-at-runlu"[\s\S]*?<\/section>/)[0];
const scripts=page.match(/<script defer src="highlights\/[^"]+"><\/script>/g);
assert.equal(scripts.length,2);
const fixture='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<link rel="stylesheet" href="highlights/home.css">'+scripts.join('')+'<body>'+block+
  `<output></output><script>
  let i=0;
  const langs=['zh','en','fr','es'];
  function inspect(){
    const root=document.querySelector('#new-at-runlu');
    if(!root.querySelector('[data-new] a'))return setTimeout(inspect,50);
    const cards=[...root.querySelectorAll('[data-new] a')];
    const columns=getComputedStyle(root.querySelector('[data-new]')).gridTemplateColumns.split(' ').length;
    if(cards.length>6||columns!==(innerWidth<620?1:3)||root.scrollWidth>root.clientWidth+1)throw Error('layout');
    if([...root.querySelectorAll('a[href^="knowledge/"]')].some(a=>a.href.includes('lang=')&&!a.href.endsWith('lang='+langs[i])))throw Error('language');
    if(++i<langs.length){document.documentElement.lang=langs[i];setTimeout(inspect,30)}
    else document.querySelector('output').textContent='passed-'+columns;
  }
  addEventListener('load',inspect);
  </script>`;
const server=http.createServer((req,res)=>{
  const p=req.url.slice(1).split('?')[0];
  if(!p)return res.end(fixture);
  if(!/^[a-zA-Z0-9_/-]+\.(html|js|css|json)$/.test(p)){res.writeHead(404);return res.end()}
  try{
    const content=read(p);
    res.setHeader('Content-Type',({'js':'text/javascript','css':'text/css','html':'text/html','json':'application/json'})[p.split('.').pop()]+'; charset=utf-8');
    res.end(content);
  }catch{res.writeHead(404);res.end()}
});
server.listen(0,'127.0.0.1',async()=>{
  try{
    for(const width of [390,1440]){
      const {stdout}=await require('node:util').promisify(execFile)('google-chrome',
        ['--headless','--disable-gpu','--disable-background-networking','--window-size='+width+',900',
         '--virtual-time-budget=7000','--dump-dom','http://127.0.0.1:'+server.address().port+'/'],{timeout:25000});
      assert(stdout.includes('<output>passed-'+(width===390?1:3)+'</output>'), 'Check viewport '+width+' '+stdout.match(/<output>.*?<\/output>/)?.[0]);
      console.log('Chrome layout OK',width);
    }
  }finally{server.close()}
});
