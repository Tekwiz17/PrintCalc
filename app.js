const $=s=>document.querySelector(s),form=$('#form'),art=$('#art'),cap=$('#caption')
let config={brand:'Bambu Lab',model:'X1 Carbon',tools:[.4],multi:false},job,step=0
const arrow='<svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 10H17M11 4L17 10 11 16"/></svg>'
const choices=(label,id,list,value,fn='')=>`<label>${label}<select id="${id}" onchange="${fn}">${list.map(x=>`<option ${x==value?'selected':''}>${x}</option>`).join('')}</select></label>`
const field=(label,id,value,min=0)=>`<label>${label}<input id="${id}" type=number step=any min="${min}" value="${value}"></label>`
const number=id=>Number($('#'+id).value)
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function go(n){
 step=n
 form.oninput=null
 $('nav').innerHTML=['Printer','Model','Pricing'].map((s,i)=>`<button class="${n===i?'active':''}" ${i>n?'disabled':''} onclick="go(${i})"><i>${i<n?'✓':i+1}</i>${s}</button>`).join('<b></b>')
 ;[setup,upload,pricing][n]()
}
function selectPrinter(brand,model){
 model=model||printers.find(p=>p[0]===brand)[1]
 config={brand,model,multi:/MMU|CFS|AD5X/.test(model),tools:Array(/H2C/.test(model)?7:/8T/.test(model)?8:/5T/.test(model)?5:/4T|U1|Creator 5/.test(model)?4:/Dual|Artisan|^J1|H2D|X2D|Creator Pro|Dreamer|3 Ultra/.test(model)?2:1).fill(.4)}
 setup()
}
function setup(){
 let {brand,model,tools,multi}=config
 const [, ,x,y,z,nozzles]=printers.find(p=>p[0]===brand&&p[1]===model)
 config.size=[x,y,z]
 let system=brand==='Bambu Lab'?(/^A1/.test(model)?'AMS Lite':'AMS'):brand==='Prusa'&&/MK[34]|CORE/.test(model)&&!model.includes('INDX')?'MMU3':brand==='Creality'&&/^(K[12]|Hi|SPARKX|Ender-3 V4)/.test(model)?'CFS':/AD5X|Guider4/.test(model)?'IFS':''
 config.system=system
 art.innerHTML='<img src="printer.svg" style="width:94%;max-height:365px" alt="Illustrative enclosed printer">'
 cap.innerHTML=brand+' '+model+'<small>'+config.size.join(' × ')+' mm build volume</small>'
 form.innerHTML='<h1>Printer setup</h1><p>Choose the printer you’ll use for this job.</p>'+
 choices('Brand','brand',['Bambu Lab','Prusa','Snapmaker','Creality','Flashforge'],brand,'selectPrinter(this.value)')+
 choices('Printer model','model',printers.filter(p=>p[0]===brand).map(p=>p[1]),model,'selectPrinter(config.brand,this.value)')+
 (/^XL|H2C|INDX/.test(model)?choices('Installed nozzles','count',/^XL/.test(model)?[1,2,5]:Array.from({length:model.includes('8T')?8:model.includes('4T')?4:7},(_,i)=>i+1),tools.length,'config.tools=Array.from({length:+this.value},(_,i)=>config.tools[i]||0.4);setup()'):'')+
 '<div class="tools">'+tools.map((d,i)=>choices(tools.length>1?'Tool '+(i+1):'Nozzle diameter','nozzle'+i,nozzles.map(v=>v+' mm'),d+' mm','config.tools['+i+']=parseFloat(this.value)')).join('')+'</div>'+
 (system?`<label class="row">${system} enabled<input type=checkbox role=switch ${multi?'checked':''} onchange="config.multi=this.checked"></label>`:'')+
 '<button class=primary onclick="save();go(1)">Continue '+arrow+'</button><div class="row"><button class=link onclick="download()"><svg width="16" height="17" stroke="currentColor" fill="none" stroke-width="1.6"><path d="M8 1V11M4 7L8 11 12 7M1 11V15H15V11"/></svg>Save config</button><button class=link onclick="document.querySelector(&quot;#restore&quot;).click()">Load config</button></div><input type=file hidden id=restore accept=".json" onchange="restoreFile(this)"><p id=error role=alert></p>'
}
function save(){try{localStorage.setItem('printcalc',JSON.stringify(config))}catch{}}
function download(){
 let a=document.createElement('a')
 a.download='PrintCalc-'+config.model+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(config,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function restore(c){
 let p=printers.find(p=>p[0]===c.brand&&p[1]===c.model)
 if(!p||!Array.isArray(c.tools)||!c.tools.length||c.tools.length>8||!c.tools.every(d=>p[5].includes(d)))throw Error()
 config={brand:c.brand,model:c.model,tools:c.tools,multi:!!c.multi}
}
async function restoreFile(input){try{restore(JSON.parse(await input.files[0].text()));setup()}catch{$('#error').textContent='Choose a valid PrintCalc configuration.'}}
function upload(){
 setup()
 form.innerHTML='<h1>Import model</h1><p>Use a sliced 3MF for the most accurate quote.</p><label class=drop><input type=file accept=".3mf,.stl,.obj"><svg width="48" viewBox="0 0 48 48" stroke="#ec552c" stroke-width="2.5" fill="none"><path d="M24 32V5M13 16L24 5 35 16M6 28V38Q6 43 11 43H37Q42 43 42 38V28"/></svg><h3>Drop a file or browse</h3><small>3MF · STL · OBJ &nbsp; up to 75 MB</small></label><p id=error role=status></p><button class=link onclick="sample()">Try a sample print</button>'
 let drop=$('.drop');drop.ondragover=e=>e.preventDefault();drop.ondrop=e=>{e.preventDefault();read(e.dataTransfer.files[0])};$('input').onchange=e=>read(e.target.files[0])
}
async function read(file){
 let status=$('#error');if(!file)return
 status.textContent='Reading model…'
 try{
 if(file.size>75000000||!/[.](stl|obj|3mf)$/i.test(file.name))throw Error('Choose a 3MF, STL or OBJ under 75 MB.')
 let buf=await file.arrayBuffer(),data=/\.3mf$/i.test(file.name)?await project(buf):standalone(buf,/\.obj$/i.test(file.name))
 if(!status.isConnected)return
 job={...data,name:file.name};go(2)
 }catch(e){status.textContent='Couldn’t read model. '+e.message}
}
function sample(){job={name:'Sample · Spiral vase',parts:1,plates:1,colors:['#ff683a'],grams:84,seconds:9900};go(2)}
function pricing(){
 let j=job
 art.innerHTML='<small>Suggested price</small><output></output><div id=breakdown></div>'
 cap.innerHTML=esc(j.name)+`<small>${j.parts||'Unknown'} part${j.parts===1?'':'s'} · ${j.plates} plate${j.plates===1?'':'s'}</small>`+j.colors.map(c=>`<span title="${c}" style="display:inline-block;width:20px;height:20px;border-radius:50%;background:${c};border:1px solid #fff;margin:6px 2px"></span>`).join('')
 let large=j.dimensions?.some((d,i)=>d>config.size[i]+.01)
 form.innerHTML='<h1>Print pricing</h1><p>'+[j.grams?'File weight':'Estimated weight',j.seconds?'file time':'estimated time'].join(' · ')+'. Adjust to match your slicer.</p>'+
 (large?'<p id=warning>Check orientation and build volume. The model may be too large.</p>':'')+
 (!j.grams||!j.seconds?'<details><summary>Estimate settings</summary><div class=row>'+field('Infill %','infill',15)+field('Density g/cm³','density',1.24,.01)+field('Flow mm³/s','flow',Math.round(7*config.tools[0]/.4*10)/10,.01)+'</div><small>PLA defaults. Allow extra weight for supports and purge.</small></details>':'')+
 '<div class=row>'+field('Filament (g)','grams',j.grams||0,.001)+field('Time (hours)','hours',0,.001)+'</div><div class=row>'+field('Roll cost ($)','cost',20)+field('Roll weight (g)','weight',1000,.01)+'</div><div class=row>'+field('Filament multiplier','factor',2)+field('Hourly charge ($)','rate',3)+'</div>'+field('Machine running cost ($/hour)','running',.5)+'<p id=error role=status></p><button class=primary onclick="go(1)">New print '+arrow+'</button>'
 if($('#infill'))$('#infill').max=100
 function estimate(){
  let g=j.grams
  if(!g){
   let shell=Math.min(j.volume,j.area*config.tools[0]*2)
   g=(shell+(j.volume-shell)*number('infill')/100)*number('density')/1000
   $('#grams').value=g.toFixed(2)
  }
  $('#hours').value=((j.seconds||g*1000/number('density')/number('flow')*1.2+300*j.plates)/3600).toFixed(3)
 }
 function update(){
  let valid=[...form.querySelectorAll('input')].every(e=>e.value!==''&&e.validity.valid)
  const cents=n=>Math.round((n+Number.EPSILON)*100)
  let raw=number('grams')*number('cost')/number('weight'),material=cents(raw),hours=number('hours')
  let cost=material+cents(hours*number('running')),price=cents(raw*number('factor'))+cents(hours*number('rate'))
  valid=valid&&Number.isFinite(price+cost)
  const money=n=>'$'+(n/100).toFixed(2)
  $('output').textContent=valid?money(price):'—'
  $('#breakdown').innerHTML=valid?`<p>Filament ${money(material)} · Machine ${money(cost-material)}</p><h3>Production cost ${money(cost)}</h3><p>Estimated profit ${money(price-cost)}</p>`:''
  $('#error').textContent=!valid?'Check the values above.':price<cost?'This price is below production cost.':''
 }
 form.oninput=e=>{if(e.target.closest('details'))estimate();update()}
 estimate();update()
}
try{restore(JSON.parse(localStorage.getItem('printcalc')))}catch{}
go(0)
