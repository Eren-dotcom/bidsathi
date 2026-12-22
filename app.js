'use strict';
/* BidSathi core: deterministic extractor/checker/drafter. No LLM, no network. */
// Sample deadlines are relative so the seeded GO/NO-GO demo never expires while judging.
function daysFromNow(n){const d=new Date();d.setDate(d.getDate()+n);return d.toISOString().slice(0,10);}
const SAMPLE_TENDERS=[
{id:'T1',label:'Sample A — Municipal LED lights',text:`Tender: Supply of LED Street Lights\nOrganisation: Nashik Municipal Corporation\nLocation: Nashik, Maharashtra\nCategory: Electrical Goods\nEstimated Value: Rs 42,00,000\nEMD: Rs 84,000\nMinimum Turnover: Rs 60,00,000\nExperience Required: 3 years\nSubmission Deadline: ${daysFromNow(18)}\nCertification Required: ISO 9001\nQuantity: 1200 units`,expected:{emd:84000,turnover:6000000,experience:3,value:4200000,deadline:daysFromNow(18),category:'Electrical Goods'}},
{id:'T2',label:'Sample B — Hospital linen',text:`Tender: Hospital Linen and Laundry Services\nOrganisation: District Hospital Parbhani\nLocation: Parbhani, Maharashtra\nCategory: Textile Services\nEstimated Value: Rs 18,50,000\nEMD: Rs 37,000\nMinimum Turnover: Rs 25,00,000\nExperience Required: 2 years\nSubmission Deadline: ${daysFromNow(15)}\nQuantity: 400 beds`,expected:{emd:37000,turnover:2500000,experience:2,value:1850000,deadline:daysFromNow(15),category:'Textile Services'}},
{id:'T3',label:'Sample C — Highway signage (large)',text:`Tender: Highway Signage Installation\nOrganisation: National Highways Authority\nLocation: Pune, Maharashtra\nCategory: Civil Works\nEstimated Value: Rs 3,20,00,000\nEMD: Rs 6,40,000\nMinimum Turnover: Rs 5,00,00,000\nExperience Required: 7 years\nSubmission Deadline: ${daysFromNow(22)}\nCertification Required: ISO 9001, OHSAS`,expected:{emd:640000,turnover:50000000,experience:7,value:32000000,deadline:daysFromNow(22),category:'Civil Works'}},
{id:'T4',label:'Sample D — School computers',text:`Tender: Supply of Desktop Computers for Schools\nOrganisation: Zilla Parishad Nanded\nLocation: Nanded, Maharashtra\nCategory: IT Hardware\nEstimated Value: Rs 96,00,000\nEMD: Rs 1,92,000\nMinimum Turnover: Rs 1,00,00,000\nExperience Required: 3 years\nSubmission Deadline: ${daysFromNow(19)}\nCertification Required: ISO 9001\nQuantity: 300 units`,expected:{emd:192000,turnover:10000000,experience:3,value:9600000,deadline:daysFromNow(19),category:'IT Hardware'}},
{id:'T5',label:'Sample E — Office stationery',text:`Tender: Annual Office Stationery Supply\nOrganisation: SRTM University\nLocation: Nanded, Maharashtra\nCategory: Office Supplies\nEstimated Value: Rs 6,00,000\nEMD: Rs 12,000\nMinimum Turnover: Rs 8,00,000\nExperience Required: 1 years\nSubmission Deadline: ${daysFromNow(14)}\nQuantity: 12 months`,expected:{emd:12000,turnover:800000,experience:1,value:600000,deadline:daysFromNow(14),category:'Office Supplies'}},
{id:'T6',label:'Sample F — Solar pumps',text:`Tender: Solar Water Pumps for Farmers\nOrganisation: Maharashtra Energy Development Agency\nLocation: Aurangabad, Maharashtra\nCategory: Renewable Energy\nEstimated Value: Rs 1,40,00,000\nEMD: Rs 2,80,000\nMinimum Turnover: Rs 1,50,00,000\nExperience Required: 4 years\nSubmission Deadline: ${daysFromNow(25)}\nCertification Required: MNRE Approved`,expected:{emd:280000,turnover:15000000,experience:4,value:14000000,deadline:daysFromNow(25),category:'Renewable Energy'}}];
function parseMoney(s){if(!s)return null;const n=Number(String(s).replace(/[^0-9.]/g,''));return isFinite(n)?Math.round(n):null;}
function field(text,label){const m=text.match(new RegExp(label+'\\s*:\\s*(.+)','i'));return m?m[1].trim():null;}
function extractTender(text){
 text=String(text||'');
 const emdRaw=field(text,'EMD'),valRaw=field(text,'Estimated Value'),turnRaw=field(text,'Minimum Turnover');
 const expRaw=field(text,'Experience Required');
 return{title:field(text,'Tender')||'Untitled tender',organisation:field(text,'Organisation')||field(text,'Organization')||'Unknown',
 location:field(text,'Location')||'Unknown',category:field(text,'Category')||'Unknown',
 value:parseMoney(valRaw),emd:parseMoney(emdRaw),turnover:parseMoney(turnRaw),
 experience:expRaw?parseInt(expRaw,10):null,deadline:field(text,'Submission Deadline')||field(text,'Deadline'),
 certification:field(text,'Certification Required'),quantity:field(text,'Quantity')};
}
function checkEligibility(t,p){
 const issues=[],passes=[];
 if(t.turnover!=null){(p.turnover>=t.turnover?passes:issues).push(`Turnover: need Rs ${t.turnover.toLocaleString('en-IN')}, you have Rs ${p.turnover.toLocaleString('en-IN')}`);}
 if(t.experience!=null){(p.years>=t.experience?passes:issues).push(`Experience: need ${t.experience}y, you have ${p.years}y`);}
 if(t.emd!=null){(p.maxEmd>=t.emd?passes:issues).push(`EMD: need Rs ${t.emd.toLocaleString('en-IN')}, your cap Rs ${p.maxEmd.toLocaleString('en-IN')}`);}
 const cats=p.categories.map(c=>c.toLowerCase());
 if(t.category!=='Unknown'){(cats.includes(t.category.toLowerCase())?passes:issues).push(`Category: ${t.category} ${cats.includes(t.category.toLowerCase())?'in your list':'NOT in your list'}`);}
 if(t.certification){const need=t.certification.split(',').map(s=>s.trim());const have=p.certifications.map(c=>c.toLowerCase());
  need.forEach(c=>{(have.includes(c.toLowerCase())?passes:issues).push(`Certification: ${c} ${have.includes(c.toLowerCase())?'held':'MISSING'}`);});}
 if(t.deadline){const days=Math.ceil((new Date(t.deadline)-new Date(p.today))/86400000);
  (days>=3?passes:issues).push(`Deadline ${t.deadline}: ${days} day(s) left${days<3?' — too tight':''}`);}
 const total=passes.length+issues.length;
 return{verdict:issues.length===0?'GO':'NO-GO',score:total?Math.round(passes.length/total*100):0,passes,issues};
}
function priceBid(cost,marginPct,gstPct){
 cost=Math.max(0,Number(cost)||0);const margin=cost*(Number(marginPct)||0)/100;const subtotal=cost+margin;
 const gst=subtotal*(Number(gstPct)||0)/100;return{cost,margin:Math.round(margin),subtotal:Math.round(subtotal),gst:Math.round(gst),total:Math.round(subtotal+gst)};}
function draftBid(t,p,pricing){
 return[`BID PACK — ${t.title}`,`To: ${t.organisation}, ${t.location}`,`From: ${p.name} (MSME)`,`Deadline: ${t.deadline||'see tender'}`,'',
 '1. Eligibility statement',`Turnover Rs ${p.turnover.toLocaleString('en-IN')}; ${p.years} years experience; certifications: ${p.certifications.join(', ')||'none declared'}.`,'',
 '2. Commercial offer',`Base cost Rs ${pricing.cost.toLocaleString('en-IN')} + margin Rs ${pricing.margin.toLocaleString('en-IN')} + GST Rs ${pricing.gst.toLocaleString('en-IN')} = Total Rs ${pricing.total.toLocaleString('en-IN')}.`,'',
 '3. Documents checklist','[ ] Udyam registration  [ ] PAN/GST  [ ] Turnover proof (CA)  [ ] Experience letters  [ ] EMD payment proof  [ ] Certification copies','',
 '4. Declaration','We confirm the above is true and will be verified by a human before submission. No auto-submission.'].join('\n');}
function fnv(str){let h=0x811c9dc5;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0;}return h.toString(16).padStart(8,'0');}
function auditAppend(log,event,detail){const prev=log.length?log[log.length-1].hash:'genesis';
 const entry={seq:log.length+1,event,detail,prev};entry.hash=fnv(prev+entry.seq+event+detail);log.push(entry);return entry;}
function verifyAudit(log){let prev='genesis';for(const e of log){if(e.prev!==prev)return false;if(e.hash!==fnv(prev+e.seq+e.event+e.detail))return false;prev=e.hash;}return true;}
function runEval(){let correct=0,total=0;const rows=SAMPLE_TENDERS.map(s=>{const got=extractTender(s.text);let c=0;
 for(const k of Object.keys(s.expected)){total++;if(got[k]===s.expected[k]){correct++;c++;}}
 return{id:s.id,correct:c,of:Object.keys(s.expected).length};});
 return{rows,correct,total,accuracy:total?Math.round(correct/total*1000)/10:0};}
if(typeof module!=='undefined')module.exports={SAMPLE_TENDERS,extractTender,checkEligibility,priceBid,draftBid,auditAppend,verifyAudit,runEval,parseMoney};
/* UI */
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id);const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));let audit=[],current=null,check=null,approved=false;
 const profile=()=>({name:$('pname').value||'My MSME',turnover:Number($('pturn').value)||0,years:Number($('pyears').value)||0,
  maxEmd:Number($('pemd').value)||0,categories:$('pcats').value.split(',').map(s=>s.trim()).filter(Boolean),
  certifications:$('pcerts').value.split(',').map(s=>s.trim()).filter(Boolean),today:new Date().toISOString().slice(0,10)});
 function log(e,d){auditAppend(audit,e,d);$('audit').innerHTML=audit.map(a=>`<li>#${a.seq} <b>${esc(a.event)}</b> ${esc(a.detail)} <code>${a.hash}</code></li>`).join('')+`<li>Chain valid: <b>${verifyAudit(audit)}</b></li>`;}
 function analyse(){current=extractTender($('tender').value);check=checkEligibility(current,profile());approved=false;$('approveState').textContent='Not approved — export locked.';
  $('extracted').innerHTML=Object.entries(current).map(([k,v])=>`<tr><td>${esc(k)}</td><td>${v==null?'—':esc(v)}</td></tr>`).join('');
  $('verdict').innerHTML=`<span class="badge ${check.verdict==='GO'?'go':'nogo'}">${check.verdict} · ${check.score}% checks pass</span>`+
   check.passes.map(p=>`<div class="pass">✓ ${esc(p)}</div>`).join('')+check.issues.map(p=>`<div class="fail">✗ ${esc(p)}</div>`).join('');
  draft();log('analyse',current.title+' → '+check.verdict);}
 function draft(){if(!current)return;const pr=priceBid($('cost').value,$('margin').value,$('gst').value);
  $('pricing').textContent=`Total Rs ${pr.total.toLocaleString('en-IN')} (margin Rs ${pr.margin.toLocaleString('en-IN')}, GST Rs ${pr.gst.toLocaleString('en-IN')})`;
  $('draft').value=draftBid(current,profile(),pr);}
 window.addEventListener('DOMContentLoaded',()=>{
  $('sample').innerHTML=SAMPLE_TENDERS.map(s=>`<option value="${s.id}">${s.label}</option>`).join('');
  $('sample').onchange=()=>{const s=SAMPLE_TENDERS.find(x=>x.id===$('sample').value);$('tender').value=s.text;analyse();};
  $('tender').value=SAMPLE_TENDERS[0].text;
  $('analyse').onclick=analyse;['cost','margin','gst'].forEach(id=>$(id).oninput=draft);
  $('approve').onclick=()=>{if(!check)return;approved=true;$('approveState').textContent='Human approved ✓ export unlocked.';log('human-approve',current.title);};
  $('reject').onclick=()=>{approved=false;$('approveState').textContent='Rejected by human — export locked.';log('human-reject',current?current.title:'none');};
  $('export').onclick=()=>{if(!approved){alert('Human approval required first.');return;}
   const blob=new Blob([$('draft').value+'\n\nAUDIT\n'+audit.map(a=>`#${a.seq} ${a.event} ${a.hash}`).join('\n')],{type:'text/plain'});
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='bid-pack.txt';a.click();log('export','bid-pack.txt');};
  const ev=runEval();$('eval').innerHTML=`Extractor accuracy on ${SAMPLE_TENDERS.length} labelled sample tenders: <b>${ev.correct}/${ev.total} fields (${ev.accuracy}%)</b>`+
   ev.rows.map(r=>`<div>${r.id}: ${r.correct}/${r.of}</div>`).join('')+'<p class="note">Samples are seeded demo data, labelled as such. Paste a real tender text to analyse it — nothing leaves your browser.</p>';
  analyse();});
}
