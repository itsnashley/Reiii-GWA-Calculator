const $=id=>document.getElementById(id);
const KEY='gwa-rows';
const junk=n=>/lspu|online\.|https?:|www\.|\.com|\.edu|\.ph\b|\/\//i.test(String(n));
const ckey=n=>((String(n).match(/^\S+(?:\s*\d{1,3}\b)?/)||[n])[0]).toUpperCase().replace(/\s+/g,'');
const gf=v=>v===''||v==null||isNaN(+v)?v:(+v).toFixed(2);
function popStart(){$('pop').hidden=false;$('popmsg').textContent='Reading your picture. Please wait…';$('popbtn').textContent='Wait';$('popbtn').disabled=true;$('popnote').hidden=true;$('pop').querySelector('.spin').hidden=false}
function popDone(msg,note){$('popmsg').textContent=msg;$('popnote').hidden=!note;if(note)$('popnote').textContent='Sometimes it misses some grades or units, so please double-check every row against your report card.';$('popbtn').textContent='Next';$('popbtn').disabled=false;$('pop').querySelector('.spin').hidden=true;$('popbtn').focus()}
$('popbtn').onclick=()=>{$('pop').hidden=true};
const blank=()=>({name:'',units:'',grade:'',on:true});
let rows;
try{rows=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!Array.isArray(rows)||!rows.length)rows=[blank(),blank(),blank()];
function render(){
  rows.forEach(r=>{if(r.units!=='')r.units=Math.round(+r.units)||0});
  $('rows').textContent='';
  rows.forEach((r,i)=>{
    const d=document.createElement('div');d.className='row';
    const field=(k,type,label)=>{
      const e=document.createElement('input');e.type=type;e.setAttribute('aria-label',label);
      if(type==='checkbox'){e.checked=r[k];e.onchange=()=>{r[k]=e.checked;calc()}}
      else{if(k==='units'){e.type='text';e.inputMode='numeric';e.onbeforeinput=ev=>{if(ev.data&&/[^\d—]/.test(ev.data))ev.preventDefault()}}
        if(k==='grade'){e.type='text';e.inputMode='decimal';e.placeholder='—';e.onbeforeinput=ev=>{if(ev.data&&/[^\d.,—]/.test(ev.data))ev.preventDefault()}}if(k==='units'){e.placeholder='—'}if(k==='units'||k==='grade')e.setAttribute('list',k+'-list');e.value=k==='grade'?gf(r[k]):r[k];e.oninput=()=>{if(e.value==='—'){r[k]='';e.value='';calc();return}r[k]=k==='grade'?e.value.replace(',','.'):e.value;calc()};if(k==='units'||k==='grade'){e.onfocus=()=>{e.placeholder=r[k]===''?'—':String(k==='grade'?gf(r[k]):r[k]);e.value=''};e.onblur=()=>{e.value=k==='grade'?gf(r[k]):r[k];e.placeholder='—'}}}
      d.append(e);
    };
    field('on','checkbox','Include');field('name','text','Subject');field('units','number','Units');field('grade','number','Grade');
    const x=document.createElement('button');x.textContent='×';x.setAttribute('aria-label','Remove subject');
    x.onclick=()=>{rows.splice(i,1);render()};d.append(x);
    $('rows').append(d);
  });
  calc();
}
function calc(){
  let sum=0,done=0,left=0,waiting=0,noUnits=0,bad=0;
  for(const r of rows){
    if(!r.on)continue;
    const u=Math.round(+r.units)||0,g=r.grade===''?null:+r.grade;
    if(g!==null&&(g<1||g>5)){bad++;continue}
    if(u<=0){if(r.name||g!==null)noUnits++}
    else if(g===null){left+=u;waiting++}
    else{sum+=u*g;done+=u}
  }
  $('gwa').textContent=done&&!noUnits?(sum/done).toFixed(4):'—';
  $('units').textContent=done;
  $('graded').textContent=rows.filter(r=>r.on&&r.grade!==''&&+r.units>0&&+r.grade>=1&&+r.grade<=5).length+' / '+rows.filter(r=>r.on&&(r.name||r.units||r.grade!=='')).length;
  let t=done?`Based on ${done} graded units.`:'Enter units and at least one grade.';
  if(waiting)t+=` ${waiting} subject(s), ${left} units, still waiting.`;
  if(noUnits)t=`Add units to every subject first (${noUnits} missing).`;
  if(bad)t+=` ${bad} grade(s) outside 1.00 to 5.00 ignored.`;
  $('info').textContent=t;
  const goal=+$('target').value;
  let n='';
  if(goal>=1&&goal<=5){
    if(noUnits)n='Add units to every subject first.';
    else if(!left)n=!done?'Add subjects with units first.':sum/done<=goal+1e-9?'You have met this target.':'No grades are missing, and the GWA is short of this target.';
    else{
      const req=(goal*(done+left)-sum)/left;
      const g=[3,2.75,2.5,2.25,2,1.75,1.5,1.25,1].find(x=>x<=req+1e-9);
      const who=waiting===1?'the missing subject':waiting===2?'both missing subjects':`all ${waiting} missing subjects`;
      n=g?`Get at least ${g.toFixed(2)} (or better) in ${who}.`:'Not reachable this term, even with 1.00 in every missing subject.';
    }
  }
  $('need').textContent=n;
  try{localStorage.setItem(KEY,JSON.stringify(rows))}catch(e){}
}
$('add').onclick=()=>{rows.push(blank());render();const f=$('rows').lastElementChild.querySelectorAll('input')[1];f.scrollIntoView({block:'center'});f.focus({preventScroll:true})};
$('clear').onclick=()=>{rows=[blank()];render()};
$('sample').onclick=()=>$('file').click();
$('target').oninput=calc;
$('target').onchange=e=>{if(e.target.value!=='')e.target.value=(+e.target.value).toFixed(2)};
render();
function parseReport(text){
  const okG=[1,1.25,1.5,1.75,2,2.25,2.5,2.75,3,4,5],start=/^\W*\d{1,2}\s+((?:GE ELECT|NS ELEC|PATHFit|[A-Z]{2,8})(?:\s*\d{1,3})?)\b(.*)$/i,items=[];
  for(const raw of text.split('\n')){
    const line=raw.trim();if(!line)continue;
    const m=line.match(start);
    if(m)items.push({code:m[1].replace(/^psy/,'PSY').trim(),rest:m[2]});
    else if(items.length)items[items.length-1].rest+=' '+line;
  }
  return items.map(it=>{
    let t=it.rest;const gm=t.match(/\b[1-5][.,]\d{1,2}\b/);
    let g=gm&&!/waiting/i.test(t)?+gm[0].replace(',','.'):'';
    if(g!==''&&!okG.includes(g))g='';
    t=t.replace(/\b[1-5][.,]\d{1,2}\b/g,' ');
    let last=null,x;const re=/(?:^|\s)[1-9](?=\s|$)/g;
    while((x=re.exec(t)))last=x;
    const u=last?+last[0].trim():'';
    if(last)t=t.slice(0,last.index)+' '+t.slice(last.index+last[0].length);
    t=t.replace(/Waiting\s*(for)?/ig,' ').replace(/\bFaculty\b/ig,' ').replace(/\b(EXCELLENT|PASSED|FAILED|CONDITIONAL)\b/ig,' ').replace(/--|[|\[\]_]/g,' ').replace(/\s+/g,' ').trim();
    return{name:(it.code+' '+t).trim(),units:u,grade:g,on:true};
  });
}
const OCR_URL='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
(function screenshotReader(){
  $('shot').hidden=false;
  let busy=false,loading=null;
  const loadOCR=()=>window.Tesseract?Promise.resolve():(loading=loading||new Promise((ok,no)=>{
    const e=document.createElement('script');e.src=OCR_URL;e.onload=ok;e.onerror=()=>{loading=null;no(new Error('ocr-load'))};document.head.append(e)}));
  const lim=()=>new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),90000));
  async function read(f){
    if(!f||busy)return;
    busy=true;$('status').textContent='Reading your screenshot…';popStart();
    let w=null,good=false;
    try{
      await loadOCR();
      const img=await createImageBitmap(f),c=document.createElement('canvas'),k=Math.min(2,Math.sqrt(8e6/(img.width*img.height)));
      c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      w=await Tesseract.createWorker('eng');
      await w.setParameters({tessedit_pageseg_mode:'6'});
      const {data}=await Promise.race([w.recognize(c),lim()]);
      $('popmsg').textContent='Double-checking every row…';
      await w.setParameters({tessedit_pageseg_mode:'4'});
      const second=await Promise.race([w.recognize(c),lim()]).catch(()=>null);
      const found=parseReport(data.text).filter(r=>!junk(r.name));
      if(second)for(const b of parseReport(second.data.text)){
        const a=found.find(r=>ckey(r.name)===ckey(b.name));
        if(!a){if(!junk(b.name))found.push(b)}
        else{if(a.grade===''&&b.grade!=='')a.grade=b.grade;if(a.units===''&&b.units!=='')a.units=b.units}
      }
      if(!found.length)throw new Error('empty');
      rows=found;render();$('status').textContent=`Read ${found.length} subjects. Check each row.`;good=true;
    }catch(e){$('status').textContent='Couldn’t read it. Check your internet, try a clearer screenshot, or type the grades.'}
    finally{if(w)try{await w.terminate()}catch(e){}}
    busy=false;$('file').value='';popDone($('status').textContent,good);
  }
  $('file').onchange=e=>read(e.target.files[0]);
  addEventListener('paste',e=>{const f=[...(e.clipboardData?.files||[])].find(f=>f.type.startsWith('image/'));if(f)read(f)});
})();
