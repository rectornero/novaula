// node pdf.js <sito-root> <rel1> <rel2> ... : writes <rel>.pdf next to each html
const fs=require('fs'),path=require('path'),http=require('http');
const {chromium}=require('playwright');
const [,,ROOT,...RELS]=process.argv;
const types={'.html':'text/html','.css':'text/css','.js':'application/javascript','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});r.end(d)})});
(async()=>{
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));const port=srv.address().port;
 const b=await chromium.launch();
 for(const rel of RELS){
  const p=await b.newPage({viewport:{width:1920,height:1080}});
  await p.goto(`http://127.0.0.1:${port}/${rel}?pdf`,{waitUntil:'load'});
  await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(600);
  const out=path.join(ROOT,rel.replace(/\.html$/,'.pdf'));
  await p.pdf({path:out,width:'1920px',height:'1080px',printBackground:true,preferCSSPageSize:true});
  const n=await p.locator('section.slide').count();
  console.log(rel,n,'slide',fs.statSync(out).size,'byte');
  await p.close();
 }
 await b.close();srv.close();
})();
