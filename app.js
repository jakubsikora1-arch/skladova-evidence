const EXPECTED = [
["SUZUKI YFA",22,"6048"],["VW MQB A0",22,"6076"],["PSA R8",22,"1801"],["PSA X74",22,"6115"],["TOYOTA 713W",22,"6107"],["TOYOTA 714W",22,"6108"],["TOYOTA COROLA ",22,"6094"],["TOYOTA YARIS",22,"1894"],["TOYOTA YARIS",22,"1895"],["TMUK/TPCE 982A",22,"6055"],["PSA C3",22,"6199"],["PSA C3",22,"6217"],["PSA C3",22,"6332"],["TMMT 147B",22,"6063"],["TOYOTA AURIS",22,"6100"],["TMUK/TPCE 870A",22,"6051"],["TOYOTA AURIS",22,"6099"],["NISSAN X12L",22,"6050"],["NISSAN AM",22,"1624"],["VW GOLF V",22,"6195"],["VW POLO",22,"1457"],["VW GOLF V NEW",22,"6323"],["VW POLO NEW",22,"6326"],["RENAULT Megane IV",22,"6143"],["RENAULT Megane 2016",22,"6147"],["TOYOTA VERSO/AURIS",22,"6269"],["TOYOTA AURIS",22,"6320"],["TOYOTA AYGO",20,"6126"],["TOYOTA AYGO NEW",20,"6330"],["RENAULT X07 EDISON",20,"6135"],["RENAULT X07 EDISON",20,"6132"],["NISSAN B02E",20,"6064"],["NISSAN B02E",20,"6069"],["BRABUS",20,"1797"],["BRABUS",20,"1798"],["TOYOTA B3/B4",18,"6043"],["IF001 - Fiat Punto",20,"0975"],["IF002 - Fiat Punto",20,"1460"],["RF026 - Dacia Logan",20,"1656"],["RF027 - Dacia Logan",20,"1657"],["SUZUKI        YM6",18,"1258"],["RENAULT      X44",20,"0016"],["SUZUKI YY1 short",20,"0036"],["RENAULT X44 RS",20,"0037"],["SUZUKI YAA",20,"6032"],["TOYOTA B0",18,"0017"],["RENAULT X44",20,"6036"],["SUZUKI YY1 L",20,"0015"],["TOYOTA CAMRY",22,"6088"],["TOYOTA RAV4",22,"6101"]];
const API="https://kkiadrlldaaffeqktigg.supabase.co/functions/v1/sync-sklad";
const $=id=>document.getElementById(id);
const THEME_KEY="skladova-evidence-theme";
function applyTheme(theme){
 const selected=theme==="light"?"light":"dark";
 document.documentElement.dataset.theme=selected;
 try{localStorage.setItem(THEME_KEY,selected)}catch(e){console.warn("Motiv se nepodařilo uložit.",e)}
 const toggle=$("themeToggle");
 if(toggle){const next=selected==="dark"?"světlý":"tmavý";toggle.setAttribute("aria-label","Přepnout na "+next+" režim");toggle.setAttribute("title","Přepnout na "+next+" režim");toggle.setAttribute("aria-pressed",String(selected==="dark"))}
 const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=selected==="dark"?"#1f1f1f":"#1f6b3a";
}
let savedTheme=null;try{savedTheme=localStorage.getItem(THEME_KEY)}catch{}applyTheme(savedTheme==="light"?"light":"dark");

const newBlankForm=()=>EXPECTED.map(([name,diameter,reference])=>({name,diameter,reference,quantity:null}));
const SESSION_KEY="skladova-evidence-draft-v1";
function restoreSession(){try{const saved=JSON.parse(sessionStorage.getItem(SESSION_KEY));if(!Array.isArray(saved)||saved.length!==EXPECTED.length)return null;const blank=newBlankForm();for(let i=0;i<blank.length;i++){if(saved[i]?.reference!==blank[i].reference)return null;const q=saved[i]?.quantity;if(q!==null&&(!Number.isInteger(q)||q<0))return null;blank[i].quantity=q}return blank}catch{return null}}
function persistSession(){try{sessionStorage.setItem(SESSION_KEY,JSON.stringify(items))}catch(e){console.warn("Lokální průběžné uložení se nezdařilo.",e)}}
const restoredItems=restoreSession();
let items=restoredItems||newBlankForm(),connected=true;
function notify(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3200)}
function badge(msg,kind="neutral"){$("syncBadge").textContent=msg;$("syncBadge").className="badge "+kind}
function updateButtons(){$("loadBtn").disabled=!connected;$("exportBtn").disabled=!connected;$("xlsxBtn").disabled=false}
function render(){persistSession();const q=$("search").value.trim().toLocaleLowerCase("cs"),body=$("rows");body.replaceChildren();$("countLabel").textContent=items.filter(x=>x.quantity!==null).length+" / "+items.length+" vyplněno";const shown=items.map((x,i)=>({...x,index:i,displayReference:x.reference==="6132"?"6132/1608":x.reference})).filter(x=>!q||x.name.toLocaleLowerCase("cs").includes(q)||x.displayReference.includes(q));if(!shown.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=4;td.className="empty";td.textContent="Žádná položka nebyla nalezena.";tr.append(td);body.append(tr);return}shown.forEach(x=>{const tr=document.createElement("tr");for(const [cls,val] of [["name",x.name],["diameter",x.diameter],["ref",x.displayReference]]){const td=document.createElement("td");td.className=cls;td.textContent=val;tr.append(td)}const td=document.createElement("td"),input=document.createElement("input");input.type="number";input.inputMode="numeric";input.min="0";input.step="1";input.placeholder="—";input.setAttribute("aria-label","Počet kusů "+x.reference);input.value=x.quantity??"";input.addEventListener("input",()=>{const v=input.value;if(v===""||(/^\d+$/.test(v)&&Number.isSafeInteger(Number(v)))){input.classList.remove("invalid");items[x.index].quantity=v===""?null:Number(v)}else input.classList.add("invalid");$("countLabel").textContent=items.filter(z=>z.quantity!==null).length+" / "+items.length+" vyplněno"});td.append(input);tr.append(td);body.append(tr)});updateButtons()}
const ACCESS_KEY_STORAGE="skladova-evidence-access-key";
function getAccessKey(){
 let key="";try{key=localStorage.getItem(ACCESS_KEY_STORAGE)||""}catch{}
 if(!key){key=window.prompt("Zadej přístupový klíč k databázi:")||"";if(key){try{localStorage.setItem(ACCESS_KEY_STORAGE,key)}catch{}}}
 if(!key)throw Error("Export zrušen – nebyl zadán přístupový klíč.");
 return key;
}
async function api(method,body){
 let key=getAccessKey();
 const send=()=>fetch(API,{method,headers:{"Content-Type":"application/json","x-access-key":key},...(body?{body:JSON.stringify(body)}:{})});
 let r=await send();
 if(r.status===401){
  try{localStorage.removeItem(ACCESS_KEY_STORAGE)}catch{}
  key=window.prompt("Přístupový klíč nebyl přijat. Zadej správný klíč:")||"";
  if(!key)throw Error("Přístupový klíč nebyl zadán.");
  try{localStorage.setItem(ACCESS_KEY_STORAGE,key)}catch{}
  r=await send();
 }
 const data=await r.json().catch(()=>({error:"Server vrátil neplatnou odpověď."}));
 if(!r.ok)throw Error(data.error||"HTTP "+r.status);
 return data;
}
$("themeToggle").addEventListener("click",()=>applyTheme(document.documentElement.dataset.theme==="dark"?"light":"dark"));
$("syncBadge").addEventListener("click",()=>{$("newFormDialog").hidden=false;});
$("cancelNewForm").addEventListener("click",()=>{$("newFormDialog").hidden=true;});
$("clearWithoutSave").addEventListener("click",()=>{startNewForm();$("newFormDialog").hidden=true;notify("Formulář byl vymazán.");});
$("saveThenClear").addEventListener("click",async()=>{const b=$("saveThenClear");b.disabled=true;try{await saveToDatabase();startNewForm();$("newFormDialog").hidden=true;notify("Data byla uložena a formulář vymazán.")}catch(e){badge("Chyba","bad");notify("Formulář nebyl vymazán. "+e.message)}finally{b.disabled=false}});
function startNewForm(){items=newBlankForm();try{sessionStorage.removeItem(SESSION_KEY)}catch{}$("search").value="";render();badge("Nový formulář","neutral");$("statusText").textContent="Nový prázdný formulář. Poslední uložené počty načteš tlačítkem „Stáhnout poslední počty“.";}
$("loadBtn").addEventListener("click",loadData);
async function loadData(){badge("Načítám…");$("loadBtn").disabled=true;try{const data=await api("GET");if(!data.items)throw Error("V databázi zatím nejsou uložené žádné počty.");if(data.items.length!==EXPECTED.length)throw Error("Databázová data mají neplatný počet položek.");items=data.items;render();badge("Načteno","good");$("statusText").textContent=data.updated_at?"Načteno poslední uložení: "+new Date(data.updated_at).toLocaleString("cs-CZ"):"Načtené uložené počty.";notify("Poslední uložené počty byly načteny.")}catch(e){badge("Chyba","bad");notify(e.message)}finally{$("loadBtn").disabled=false}}
async function saveToDatabase(){if(items.some(x=>x.quantity!==null&&(!Number.isInteger(x.quantity)||x.quantity<0)))throw Error("Oprav neplatné hodnoty.");badge("Ukládám…");$("exportBtn").disabled=true;try{const data=await api("POST",{items});badge("Uloženo","good");$("statusText").textContent="Poslední synchronizace: "+new Date(data.updated_at).toLocaleString("cs-CZ");return data}finally{updateButtons()}}
$("exportBtn").addEventListener("click",async()=>{try{await saveToDatabase();notify("Data uložena do databáze.")}catch(e){badge("Chyba","bad");notify(e.message)}});
$("xlsxBtn").addEventListener("click",downloadXlsx);$("search").addEventListener("input",render);
async function downloadXlsx(){if(!window.ExcelJS){notify("Knihovna XLSX se nenačetla. Zkontroluj připojení k internetu.");return}const wb=new ExcelJS.Workbook();wb.creator="Skladová evidence";wb.created=new Date();const ws=wb.addWorksheet("TISK PRO ZÁPIS",{views:[{state:"frozen",ySplit:1}]});ws.columns=[{header:"Název",key:"name",width:31},{header:"Průměr",key:"diameter",width:12},{header:"Číslo ref.",key:"reference",width:16},{header:"Počet ks",key:"quantity",width:15}];const h=ws.getRow(1);h.height=25;h.eachCell(c=>{c.font={bold:true,color:{argb:"FFFFFFFF"}};c.fill={type:"pattern",pattern:"solid",fgColor:{argb:"FF1F6B3A"}}});items.forEach(x=>{const r=ws.addRow({...x,reference:String(x.reference)});r.getCell(1).fill={type:"pattern",pattern:"solid",fgColor:{argb:"FFA9EEA6"}};r.getCell(2).fill={type:"pattern",pattern:"solid",fgColor:{argb:"FFA9EEA6"}};r.getCell(3).numFmt="@";r.getCell(4).numFmt="0";r.eachCell(c=>{c.border={bottom:{style:"hair",color:{argb:"FFDCE5DC"}}};c.alignment={...(c.alignment||{}),vertical:"middle"}})});ws.autoFilter={from:"A1",to:"D50"};const buffer=await wb.xlsx.writeBuffer(),blob=new Blob([buffer],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="TISK_PRO_ZAPIS.xlsx";a.click();URL.revokeObjectURL(url);notify("Soubor XLSX byl připraven.")}
render();
badge("Nový formulář","neutral");
$("statusText").textContent=restoredItems?"Obnoven rozpracovaný formulář z této relace. Poslední uložené počty načteš tlačítkem „Stáhnout poslední počty“.":"Nový prázdný formulář. Poslední uložené počty načteš tlačítkem „Stáhnout poslední počty“.";
