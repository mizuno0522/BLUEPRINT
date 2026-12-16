// audio/scripts.json を作り直す。node tools/build_scripts.js（リポジトリのルートで、Playwright が必要）
// アプリと説明書の #scripts-json から文章を集め、ハッシュを付け、audio/readings.json の規則で reading（合成用の読み）を付ける。
const fs=require('fs'),path=require('path'),crypto=require('crypto');const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const h12=t=>crypto.createHash('sha256').update(t.normalize('NFC').trim(),'utf8').digest('hex').slice(0,12);
(async()=>{
 const b=await chromium.launch(),p=await b.newPage(),raw=[];
 for(const f of ['index.html','guide.html']){await p.goto('file://'+path.join(root,f)+'#scripts-json');await p.waitForSelector('#scriptsJson',{state:'attached'});raw.push(...JSON.parse(await p.textContent('#scriptsJson')))}
 await b.close();
 const R=JSON.parse(fs.readFileSync(path.join(root,'audio/readings.json'),'utf8'));
 const rules=R.rules.slice().sort((a,b)=>b[0].length-a[0].length);
 const read=t=>{let out='',i=0;while(i<t.length){const r=rules.find(([k])=>t.startsWith(k,i));if(r){out+=r[1];i+=r[0].length}else{out+=t[i++]}}return out};
 const old=JSON.parse(fs.readFileSync(path.join(root,'audio/scripts.json'),'utf8'));
 const items=raw.map(({id,text})=>{const h=h12(text),it={id,hash:h,file:h+'.mp3',text};const r=read(text);if(r!==text)it.reading=r;return it});
 if(new Set(items.map(i=>i.hash)).size!==items.length)throw new Error('hash collision');
 fs.writeFileSync(path.join(root,'audio/scripts.json'),JSON.stringify({version:3,hash:old.hash,reading:'reading があれば、合成にはそれを渡す（表示とハッシュは text のまま）',items},null,1)+'\n');
 console.log(items.length,'items,',items.filter(i=>i.reading).length,'with reading');
})();
