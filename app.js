const $=s=>document.querySelector(s),form=$('#form'),art=$('#art'),cap=$('#caption')
let config={brand:'Bambu Lab',model:'X1 Carbon',tools:[.4],multi:false},job,step=0
const arrow='<svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 10H17M11 4L17 10 11 16"/></svg>'
const field=(label,id,value,min=0)=>`<label>${label}<input id="${id}" type=number step=any min="${min}" value="${value}"></label>`
const number=id=>Number($('#'+id).value)
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function go(n){
 step=n
 form.oninput=null
 $('nav').innerHTML=['Printer','Model','Pricing'].map((s,i)=>`<button class="${n===i?'active':''}" ${i>n?'disabled':''} onclick="go(${i})"><i>${i<n?'✓':i+1}</i>${s}</button>`).join('<b></b>')
 ;[setup,upload,pricing][n]()
}
let preset,custom
function setMode(isCustom){
 if(config.custom)custom=config
 else preset=config
 config=isCustom?(custom||{custom:true,brand:'Custom',model:'My printer',size:[220,220,250],tools:[.4],multi:false}):preset||{brand:'Bambu Lab',model:'X1 Carbon',tools:[.4],multi:false}
 setup()
}
function selectPrinter(brand,model){
 config={brand,model,multi:/MMU|CFS|AD5X|[PH]3C/.test(model),tools:Array(model==='H3C'?9:/H2C/.test(model)?7:/8T/.test(model)?8:/5T|P3C/.test(model)?5:/4T|U1|Creator 5/.test(model)?4:/Dual|Artisan|^J1|H2D|X2D|Creator Pro|Creator [34]|^Dreamer$|3 Ultra|2T|CR-X|^Inventor$/.test(model)?2:1).fill(.4)}
 setup()
}
const options=new Map()
function choice(title,key,value,list,fn){
 options.set(key,{title,list,fn,value})
 return `<div class=label>${title}<button class=choice id="${key}" aria-haspopup="dialog" onclick="chooseOption('${key}')">${esc(String(value))}</button></div>`
}
function chooseOption(key){
 const {title,list,fn,value}=options.get(key),box=$('#searchBox'),results=$('#results'),search=key==='model'
 $('#pickerTitle').textContent=title
 box.hidden=!search;box.value=''
 const normalize=s=>s.toLowerCase().replace(/[^a-z0-9+]/g,'')
 function show(){
  results.replaceChildren()
  for(let item of list){
   let name=search?item[0]+' '+item[1]:String(item)
   if(!box.value.trim().split(/\s+/).every(s=>normalize(name).includes(normalize(s))))continue
   let btn=document.createElement('button')
   btn.textContent=name
   if(search){
    let sub=document.createElement('small')
    sub.textContent=item.slice(2,5).join(' × ')+' mm'
    btn.append(sub)
   }
   if(name===String(value))btn.className='chosen'
   btn.onclick=()=>{picker.close();fn(item);setup();$('#'+key)?.focus()}
   results.append(btn)
  }
  if(!results.children.length)results.textContent='No matching presets. Try Custom.'
  results.scrollTop=0
 }
 box.oninput=show
 box.onkeydown=e=>{if(e.key==='Enter')results.querySelector('button')?.click();if(e.key==='ArrowDown')results.querySelector('button')?.focus()}
 show();picker.showModal()
 if(search)box.focus()
 else results.querySelector('.chosen')?.focus()
}
function caption(){
 cap.innerHTML=esc((config.custom?'':config.brand+' ')+config.model)+'<small>'+config.size.join(' × ')+' mm build volume</small>'
}
function photo(){
 const {brand,model}=config,name=brand+' '+model
 art.replaceChildren()
 if(config.custom){art.innerHTML='<img class=mark src="favicon.svg" alt="">';return}
 const root=brand==='Bambu Lab'?'bambulab/BambuStudio/master/resources/profiles/BBL':'OrcaSlicer/OrcaSlicer/main/resources/profiles/'+brand
 let urls=[...(photos[name]||['https://raw.githubusercontent.com/'+root+'/'+encodeURIComponent(name.replace(' CFS-C','_CFS-C'))+'_cover.png'])]
 if(brand==='Bambu Lab'&&highRes[model])urls.unshift(highRes[model])
 productPhoto(name,urls)

}
function setup(){
document.querySelector('.preview')?.remove()
 options.clear()
 let {brand,model,tools,multi,custom:isCustom}=config
 let p=printers.find(p=>p[0]===brand&&p[1]===model)
 if(!isCustom)config.size=p.slice(2,5)
 let system=isCustom?'Multi-material':brand==='Bambu Lab'?(/^A1/.test(model)?'AMS Lite':model==='P3C'?'AMS 3P':model==='H3C'?'AMS 3H':'AMS'):brand==='Prusa'&&/MK[34]|CORE/.test(model)&&!model.includes('INDX')?(model.includes('MMU2')?'MMU2S':'MMU3'):brand==='Creality'&&/^(K[12]|Hi|SPARKX|Ender-3 V4)/.test(model)?'CFS':/AD5X|Guider4/.test(model)?'IFS':''
 config.system=system
 photo();caption()
 let max=isCustom?16:model==='H3C'?9:/[PH][23]C/.test(model)?7:model.includes('8T')?8:model.includes('4T')?4:0
 let counts=!isCustom&&/^XL/.test(model)?[1,2,5]:Array.from({length:max},(_,i)=>i+1)
 let fields=isCustom?`<label>Printer name<input id=customName type=text maxlength=70 required></label><div class=row>${config.size.map((v,i)=>field('XYZ'[i]+' (mm)','size'+i,v,1)).join('')}</div>`:
 choice('Printer','model',brand+' '+model,printers,r=>selectPrinter(...r)) 
 form.innerHTML=`<h1>Printer setup</h1><div class="segments"><button aria-pressed="${!isCustom}" onclick="setMode(false)">Preset</button><button aria-pressed="${!!isCustom}" onclick="setMode(true)">Custom</button></div>`+fields+
 (counts.length?choice('Installed nozzles','count',tools.length,counts,n=>config.tools=Array.from({length:n},(_,i)=>tools[i]||.4)):'')+
 '<div class="tools">'+tools.map((d,i)=>isCustom?field('Tool '+(i+1)+' (mm)','nozzle'+i,d,.05):choice(tools.length>1?'Tool '+(i+1):'Nozzle diameter','nozzle'+i,d+' mm',p[5].map(n=>n+' mm'),s=>tools[i]=parseFloat(s))).join('')+'</div>'+
 (system?`<label class="row">${system} enabled<input type=checkbox role=switch ${multi?'checked':''} onchange="config.multi=this.checked"></label>`:'')+
 '<button class=primary onclick="if(validConfig()){save();go(1)}">Continue '+arrow+'</button><div class="row"><button class=link onclick="if(validConfig())download()">Export config ↓</button><button class=link onclick="document.querySelector(&quot;#restore&quot;).click()">Import config ↑</button></div><input type=file hidden id=restore accept=".json" onchange="restoreFile(this)"><p id=error role=alert></p>'
 if(isCustom){
  $('#customName').value=model
  for(let input of form.querySelectorAll('input[type=number],input[type=text]')){
   input.required=true
   if(input.type==='number')input.max=input.id.startsWith('size')?10000:5
   input.oninput=()=>{
    config.model=$('#customName').value.trim()
    config.size=config.size.map((_,i)=>number('size'+i))
    config.tools=tools.map((_,i)=>number('nozzle'+i))
    caption()
   }
  }
 }
}
function validConfig(){
 if(!config.custom)return true
 if(!config.model||form.querySelector(':invalid')){$('#error').textContent='Enter a name, dimensions from 1–10000 mm and nozzles from 0.05–5 mm.';return false}
 return true
}
function save(){try{localStorage.setItem('printcalc',JSON.stringify(config))}catch{}}
function download(){
 let a=document.createElement('a')
 a.download='PrintCalc-'+config.model+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(config,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function restore(c){
 if(c.custom===true){
  const range=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max
  if(typeof c.model!=='string'||!c.model.trim()||c.model.length>70||!Array.isArray(c.size)||c.size.length!==3||!c.size.every(n=>range(n,1,10000))||!Array.isArray(c.tools)||!c.tools.length||c.tools.length>16||!c.tools.every(n=>range(n,.05,5)))throw Error()
  config={custom:true,brand:'Custom',model:c.model.trim(),size:c.size,tools:c.tools,multi:!!c.multi}
  return
 }
 let p=printers.find(p=>p[0]===c.brand&&p[1]===c.model)
 if(!p||!Array.isArray(c.tools)||!c.tools.length||c.tools.length>9||!c.tools.every(d=>p[5].includes(d)))throw Error()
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
function sample(){job={views:sampleViews(),name:'Sample · Vase & coaster',parts:2,plates:2,colors:['#ff683a','#42888b'],grams:84,seconds:9900};go(2)}
function pricing(){
 let j=job
 art.innerHTML='<small>Suggested price</small><output></output><div id=breakdown></div>'
 cap.innerHTML=esc(j.name)+`<small>${j.parts||'Unknown'} part${j.parts===1?'':'s'} · ${j.plates} plate${j.plates===1?'':'s'}</small>`+j.colors.map(c=>`<span title="${c}" style="display:inline-block;width:20px;height:20px;border-radius:50%;background:${c};border:1px solid #fff;margin:6px 2px"></span>`).join('')
 form.innerHTML='<h1>Print pricing</h1><h3 id=scopeName></h3><p id=source></p><button class=link id=resetValues hidden>Reset weight and time</button>'+
 '<p id=warning hidden>Check orientation and build volume. The model may be too large.</p>'+
 '<details><summary>Estimate settings</summary><div class=row>'+field('Infill %','infill',15)+field('Density g/cm³','density',1.24,.01)+field('Flow mm³/s','flow',Math.round(7*config.tools[0]/.4*10)/10,.01)+'</div><small>PLA defaults. Allow extra weight for supports and purge.</small></details>'+
 '<div class=row>'+field('Filament (g)','grams',j.grams||0,.001)+field('Time (hours)','hours',0,.001)+'</div><div class=row>'+field('Roll cost ($)','cost',20)+field('Roll weight (g)','weight',1000,.01)+'</div><div class=row>'+field('Filament multiplier','factor',2)+field('Hourly charge ($)','rate',3)+'</div>'+field('Machine running cost ($/hour)','running',.5)+'<p id=error role=status></p><button class=primary onclick="go(1)">New print '+arrow+'</button>'
 if($('#infill'))$('#infill').max=100
 const selection=projectSelection(j),overrides=new Map()
 let scope
 function estimate(){
  scope=selection.scope()
  const m=measurements(j,scope),saved=overrides.get(scope.key)
  $('#grams').value=saved?.grams??(scope.count&&!m.manualWeight?m.grams.toFixed(2):'')
  $('#hours').value=saved?.hours??(scope.count&&!m.manualTime?(m.seconds/3600).toFixed(3):'')
  $('#scopeName').textContent=scope.label
  $('#source').textContent=!scope.count?'Choose a part, plate or the entire project.':saved?'Using edited values for this selection.':m.manualTime||m.manualWeight?'Missing part data. Enter weight and time from your slicer.':[m.estimatedWeight?'Estimated weight':'File weight',m.estimatedTime?'estimated time':'file time'].join(' · ')+'. Adjust to match your slicer.'
  $('details').hidden=!m.estimatedTime&&!m.estimatedWeight
  $('#resetValues').hidden=!saved
  for(const id of ['grams','hours'])$('#'+id).disabled=!scope.count
  let dims=scope.groups.flatMap(g=>g.parts).map(p=>p.dimensions).filter(Boolean)
  $('#warning').hidden=!dims.some(d=>d.some((x,i)=>x>config.size[i]+.01))
 }
 $('#resetValues').onclick=()=>{overrides.delete(scope.key);estimate();update()}
 function update(){
  let valid=!!scope.count&&[...form.querySelectorAll('input')].filter(e=>!e.closest('details[hidden]')).every(e=>e.value!==''&&e.validity.valid)
  const cents=n=>Math.round((n+Number.EPSILON)*100)
  let raw=number('grams')*number('cost')/number('weight'),material=cents(raw),hours=number('hours')
  let cost=material+cents(hours*number('running')),price=cents(raw*number('factor'))+cents(hours*number('rate'))
  valid=valid&&Number.isFinite(price+cost)
  const money=n=>'$'+(n/100).toFixed(2)
  $('output').textContent=valid?money(price):'—'
  $('#breakdown').innerHTML=valid?`<p>Filament ${money(material)} · Machine ${money(cost-material)}</p><h3>Production cost ${money(cost)}</h3><p>Estimated profit ${money(price-cost)}</p>`:''
  $('#error').textContent=!scope.count?'':!valid?'Check the values above.':price<cost?'This price is below production cost.':''
 }
 form.oninput=e=>{if(e.target.closest('details')){overrides.delete(scope.key);estimate()}
  if(['hours','grams'].includes(e.target.id)){
   overrides.set(scope.key,{grams:$('#grams').value,hours:$('#hours').value})
   $('#source').textContent='Using edited values for this selection.'
   $('#resetValues').hidden=false
  }
  update()}
 estimate();update();mountPreview(j,selection,()=>{estimate();update()})
}
try{restore(JSON.parse(localStorage.getItem('printcalc')))}catch{}
go(0)
