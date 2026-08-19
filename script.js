const grants = [
  "SCHOOL GRANT","PTA MEETING","ECO CLUB GRANT","LBA GRANT",
  "UDISE+ GRANT","SDMC TRAINING","LIBRARY GRANT","TLM GRANT","OTHER"
];

const $ = id => document.getElementById(id);
const money = n => Number(n||0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
const blank = () => grants.map(()=>0);

let data = JSON.parse(localStorage.getItem("pfmsLedgerV2") || "[]");
let settings = JSON.parse(localStorage.getItem("pfmsSettingsV2") || "{}");

$("schoolName").value = settings.school || $("schoolName").value;
$("financialYear").value = settings.year || $("financialYear").value;
$("openingDate").value = settings.openingDate || "";

function makeInputs(){
  ["receiptInputs","paymentInputs"].forEach((id,side)=>{
    const box=$(id); box.innerHTML="";
    grants.forEach((g,i)=>{
      const lab=document.createElement("label");
      lab.innerHTML=`${g}<input type="number" min="0" step="0.01" id="${side}${i}" value="0">`;
      box.appendChild(lab);
    });
  });
}
makeInputs();

$("saveSettings").onclick=()=>{
  settings={
    school:$("schoolName").value.trim(),
    year:$("financialYear").value.trim(),
    openingDate:$("openingDate").value
  };
  localStorage.setItem("pfmsSettingsV2",JSON.stringify(settings));
  render();
  alert("School details saved.");
};

$("addBtn").onclick=()=>{
  const date=$("entryDate").value;
  const particulars=$("entryParticulars").value.trim() || "ಜಮಾ / ಖರ್ಚು";
  if(!date){alert("Please select Date.");return;}
  const receipt=grants.map((_,i)=>Number($(`receiptInputs${i}`).value)||0);
  const payment=grants.map((_,i)=>Number($(`paymentInputs${i}`).value)||0);
  if(receipt.every(x=>x===0) && payment.every(x=>x===0)){
    alert("Enter at least one Receipt or Payment amount.");return;
  }
  data.push({date,particulars,receipt,payment});
  data.sort((a,b)=>a.date.localeCompare(b.date));
  save(); clearEntry(); render();
};

function clearEntry(){
  $("entryDate").value="";
  $("entryParticulars").value="ಜಮಾ / ಖರ್ಚು";
  grants.forEach((_,i)=>{
    $(`receiptInputs${i}`).value=0;
    $(`paymentInputs${i}`).value=0;
  });
}

function save(){localStorage.setItem("pfmsLedgerV2",JSON.stringify(data));}

function del(i){
  if(confirm("Delete this ledger period?")){
    data.splice(i,1); save(); render();
  }
}

function edit(i){
  const x=data[i];
  $("entryDate").value=x.date;
  $("entryParticulars").value=x.particulars;
  grants.forEach((_,j)=>{
    $(`receiptInputs${j}`).value=x.receipt[j]||0;
    $(`paymentInputs${j}`).value=x.payment[j]||0;
  });
  data.splice(i,1); save(); render();
  window.scrollTo({top:0,behavior:"smooth"});
}

function totals(){
  const r=blank(),p=blank();
  data.forEach(x=>{
    grants.forEach((_,i)=>{
      r[i]+=Number(x.receipt[i]||0);
      p[i]+=Number(x.payment[i]||0);
    });
  });
  return {r,p};
}

function render(){
  $("printTitle").textContent=`CANARA BANK PFMS CASH LEDGER ${settings.year||""}`;
  $("printSchool").textContent=`SCHOOL NAME : ${settings.school||""}`;

  const body=$("ledgerBody"); body.innerHTML="";
  const runningR=blank(),runningP=blank();

  // Each Excel-style period is shown as 3 rows: Opening, Receipt/Payment, Total/Balance.
  data.forEach((x,i)=>{
    const openingR=runningR.slice(), openingP=runningP.slice();
    const totalR=runningR.map((v,j)=>v+(x.receipt[j]||0));
    const totalP=runningP.map((v,j)=>v+(x.payment[j]||0));
    const d=new Date(x.date).toLocaleDateString("en-GB");

    body.appendChild(makeRow("opening",d,"ಪ್ರಾ ಶಿಲ್ಕು",openingR,openingP,null));
    body.appendChild(makeRow("receipt","",x.particulars,x.receipt,x.payment,i));
    body.appendChild(makeRow("total","", "ಒಟ್ಟು / ಅಂ.ಶಿಲ್ಕು",totalR,totalP,null));

    grants.forEach((_,j)=>{runningR[j]=totalR[j];runningP[j]=totalP[j];});
  });

  const t=totals();
  const tr=document.createElement("tr");
  tr.className="totalrow";
  tr.innerHTML=`<td colspan="2">TOTAL</td>${t.r.map(v=>`<td>${money(v)}</td>`).join("")}<td class="spacer"></td>
    <td colspan="2">TOTAL</td>${t.p.map(v=>`<td>${money(v)}</td>`).join("")}<td class="no-print"></td>`;
  $("ledgerFoot").innerHTML=""; $("ledgerFoot").appendChild(tr);
}

function makeRow(cls,date,text,left,right,index){
  const tr=document.createElement("tr"); tr.className=cls;
  let html=`<td>${date}</td><td>${text}</td>`;
  html+=left.map(v=>`<td>${money(v)}</td>`).join("");
  html+=`<td class="spacer"></td><td>${date}</td><td>${cls==="opening"?"ಪ್ರಾ ಶಿಲ್ಕು":cls==="receipt"?"ಖರ್ಚು":"ಅಂ.ಶಿಲ್ಕು"}</td>`;
  html+=right.map(v=>`<td>${money(v)}</td>`).join("");
  html+=`<td class="action-cell no-print">${index!==null?`<button onclick="edit(${index})">Edit</button> <button onclick="del(${index})">Delete</button>`:""}</td>`;
  tr.innerHTML=html; return tr;
}

$("printBtn").onclick=()=>window.print();

$("clearBtn").onclick=()=>{
  if(confirm("Delete all ledger data from this browser?")){
    data=[]; save(); render();
  }
};

render();
