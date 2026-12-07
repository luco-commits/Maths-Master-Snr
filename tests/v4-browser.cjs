'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png'};
const server=http.createServer((req,res)=>{
  let url=new URL(req.url,'http://127.0.0.1');
  let file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
  res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true});
 try{
  const url='http://127.0.0.1:'+server.address().port+'/';
  for(const width of [360,768,1440]){
   const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'allow'});
   const page=await ctx.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   await page.goto(url);await page.locator('.strand-card').first().waitFor();
   await page.evaluate(()=>{localStorage.setItem('snrCompleted','7');localStorage.setItem('snrBest','80');});
   await page.locator('#year-level-select').selectOption('Year 7');
   await page.locator('#v4-difficulty').selectOption('advanced');
   await page.locator('button[onclick="showStrand(\'number\')"]').click();
   await page.locator('button[onclick="showTopic(\'practice\',\'ac7N01\')"]').click();
   await page.locator('.q-card').waitFor();
   await page.locator('#btn-working').click();
   await page.locator('#step-btn').click();
   const color=await page.locator('.step-item').first().evaluate(el=>getComputedStyle(el).color);
   assert.equal(color,'rgb(30, 41, 59)');
   const layout=await page.evaluate(()=>({viewport:innerWidth,body:document.body.scrollWidth,question:document.querySelector('.q-card').getBoundingClientRect().right,working:document.querySelector('.working-box').getBoundingClientRect().right}));
   assert.ok(layout.body<=width+1&&layout.question<=width+1&&layout.working<=width+1,JSON.stringify(layout));
   await page.locator('#tab-draw').click();await page.locator('#drawing-canvas').waitFor({state:'visible'});
   const canvas=await page.locator('#drawing-canvas').boundingBox();assert.ok(canvas.width>0&&canvas.x+canvas.width<=width+1);
   await page.mouse.move(canvas.x+12,canvas.y+12);await page.mouse.down();await page.mouse.move(canvas.x+35,canvas.y+35);await page.mouse.up();
   await page.locator('#nav-logo').click();await page.getByRole('button',{name:'Exam',exact:true}).click();
   await page.locator('button[onclick="showStrand(\'number\')"]').click();
   await page.locator('button[onclick="showTopic(\'practice\',\'ac7N01\')"]').click();
   await page.locator('#tab-type').click();
   assert.equal(await page.locator('#btn-working').isVisible(),false);
   for(let i=0;i<25;i++){
    const answer=await page.evaluate('CUR_Q.a');
    await page.locator('#type-answer').fill(answer);
    await page.locator('#check-btn').click();
    await page.locator('.result-correct').waitFor();
    await page.locator('#next-btn-area button').click();
   }
   await page.getByText('Session Complete!',{exact:true}).waitFor();
   const progress=await page.evaluate(()=>({completed:localStorage.getItem('snrCompleted'),best:localStorage.getItem('snrBest'),topic:JSON.parse(localStorage.getItem('snrTopicProgressV4'))}));
   assert.equal(progress.completed,'8');assert.equal(progress.best,'100');assert.equal(progress.topic['Year 7|number|practice|ac7N01'].best,100);
   await page.locator('#year-level-select').selectOption('Year 12');
   await page.locator('button[onclick="showStrand(\'specialist\')"]').click();
   await page.locator('button[onclick="showTopic(\'unit4\',\'t4\')"]').click();
   await page.locator('.q-card').waitFor();
   assert.equal(errors.length,0,errors.join('\n'));
   await page.reload();await page.locator('.strand-card').first().waitFor();
   assert.equal(await page.locator('#year-level-select').inputValue(),'Year 12');
   await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
   const cached=await page.evaluate(async()=>await caches.keys());
   assert.ok(cached.includes('maths-master-snr-v4-2027-curriculum'),JSON.stringify(cached));
   await ctx.setOffline(true);await page.reload();await page.locator('.strand-card').first().waitFor();await ctx.setOffline(false);
   await ctx.close();console.log('PASS: '+width+'px dashboard, study, drawing, exam, progress, senior topic, reload and offline');
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
