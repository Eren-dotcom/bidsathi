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
function parseMoney(s){if(!s)return null;const str=String(s).toLowerCase();
 if(/%/.test(str))return null; // 'EMD: 2% of value' is not Rs 2
 const m=str.match(/(\d[\d,]*\.?\d*)\s*(crores?|lakhs?|lacs?|thousand|k\b)?/);if(!m)return null;
 const mult=/crore/.test(m[2]||'')?1e7:/lakh|lac/.test(m[2]||'')?1e5:/thousand|^k/.test(m[2]||'')?1e3:1;
 const n=Number(m[1].replace(/,/g,''))*mult;return isFinite(n)?Math.round(n):null;}
function field(text,label){const m=text.match(new RegExp('(?:^|\\n)\\s*(?:'+label+')\\s*:\\s*(.+)','i'));return m?m[1].trim():null;}
function parseDeadline(s){if(!s)return null;const str=String(s).trim();
 let m=str.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return iso(+m[1],+m[2],+m[3]);
 m=str.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);if(m)return iso(+m[3],+m[2],+m[1]); // Indian DD/MM/YYYY
 const mon={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
 m=str.match(/(\d{1,2})\s+([a-z]{3})[a-z]*\s+(\d{4})/i);if(m&&mon[m[2].toLowerCase()])return iso(+m[3],mon[m[2].toLowerCase()],+m[1]);
 m=str.match(/([a-z]{3})[a-z]*\s+(\d{1,2}),?\s+(\d{4})/i);if(m&&mon[m[1].toLowerCase()])return iso(+m[3],mon[m[1].toLowerCase()],+m[2]);
 return null;
 function iso(y,mo,d){const dt=new Date(Date.UTC(y,mo-1,d));return dt.getUTCFullYear()===y&&dt.getUTCMonth()===mo-1&&dt.getUTCDate()===d?dt.toISOString().slice(0,10):null;}}
function extractTender(text){
 text=String(text||'');
 const emdRaw=field(text,'EMD Amount|Earnest Money Deposit|EMD'),
 valRaw=field(text,'Estimated Value|Estimated Cost|Tender Value'),
 turnRaw=field(text,'Minimum Turnover|Annual Turnover|Turnover Required|Turnover');
 const expRaw=field(text,'Experience Required|Minimum Experience|Experience');
 const dlRaw=field(text,'Submission Deadline|Bid Submission End Date|Last Date of Submission|Last Date|Deadline');
 return{title:field(text,'Tender|Title')||'Untitled tender',organisation:field(text,'Organisation|Organization')||'Unknown',
 location:field(text,'Location')||'Unknown',category:field(text,'Category')||'Unknown',
 value:parseMoney(valRaw),emd:parseMoney(emdRaw),turnover:parseMoney(turnRaw),
 experience:expRaw?parseInt(expRaw,10):null,deadline:parseDeadline(dlRaw)||dlRaw,
 certification:field(text,'Certifications Required|Certification Required|Certification'),quantity:field(text,'Quantity')};
}
function checkEligibility(t,p){
 const issues=[],passes=[];
 if(t.turnover!=null){(p.turnover>=t.turnover?passes:issues).push(`Turnover: need Rs ${t.turnover.toLocaleString('en-IN')}, you have Rs ${p.turnover.toLocaleString('en-IN')}`);}
 if(t.experience!=null){(p.years>=t.experience?passes:issues).push(`Experience: need ${t.experience}y, you have ${p.years}y`);}
 if(t.emd!=null){(p.maxEmd>=t.emd?passes:issues).push(`EMD: need Rs ${t.emd.toLocaleString('en-IN')}, your cap Rs ${p.maxEmd.toLocaleString('en-IN')}`);}
 const cats=p.categories.map(c=>c.toLowerCase());
 const catOk=t.category!=='Unknown'&&cats.some(c=>c.includes(t.category.toLowerCase())||t.category.toLowerCase().includes(c));
 if(t.category!=='Unknown'){(catOk?passes:issues).push(`Category: ${t.category} ${catOk?'in your list':'NOT in your list'}`);}
 if(t.certification){const norm=c=>c.toLowerCase().replace(/[:\-]\s*\d{4}\b/g,'').replace(/\([^)]*\)/g,'').trim();
  const need=t.certification.split(',').map(s=>s.trim()).filter(Boolean);const have=p.certifications.map(norm);
  need.forEach(c=>{const ok=have.some(h=>h===norm(c)||h.includes(norm(c))||norm(c).includes(h));
   (ok?passes:issues).push(`Certification: ${c} ${ok?'held':'MISSING'}`);});}
 if(t.deadline){const iso=parseDeadline(t.deadline);
  if(!iso)issues.push(`Deadline '${t.deadline}': could not parse — verify manually`);
  else{const days=Math.round((new Date(iso)-new Date(p.today))/86400000);
   (days>=3?passes:issues).push(`Deadline ${iso}: ${days} day(s) left${days<0?' — already passed':days<3?' — too tight':''}`);}}
 if(!passes.length&&!issues.length)issues.push('No eligibility fields found in this text — cannot call GO');
 const total=passes.length+issues.length;
 return{verdict:issues.length===0?'GO':'NO-GO',score:total?Math.round(passes.length/total*100):0,passes,issues};
}
function priceBid(cost,marginPct,gstPct){
 cost=Math.round(Math.max(0,Number(cost)||0));
 const marginPctC=Math.max(0,Number(marginPct)||0),gstPctC=Math.min(100,Math.max(0,Number(gstPct)||0));
 const margin=Math.round(cost*marginPctC/100);const subtotal=cost+margin;
 const gst=Math.round(subtotal*gstPctC/100);
 return{cost,margin,subtotal,gst,total:subtotal+gst};} // components always sum to total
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
if(typeof module!=='undefined')module.exports={SAMPLE_TENDERS,extractTender,checkEligibility,priceBid,draftBid,auditAppend,verifyAudit,runEval,parseMoney,parseDeadline};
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
  $('approve').onclick=()=>{if(!check)return;approved=true;$('approveState').textContent='Human approved ✓ export unlocked.';log('human-approve',current.title+' ('+check.verdict+')');};
  $('reject').onclick=()=>{approved=false;$('approveState').textContent='Rejected by human — export locked.';log('human-reject',current?current.title:'none');};
  $('export').onclick=()=>{if(!approved){alert('Human approval required first.');return;}
   const blob=new Blob([$('draft').value+'\n\nAUDIT\n'+audit.map(a=>`#${a.seq} ${a.event} ${a.hash}`).join('\n')],{type:'text/plain'});
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='bid-pack.txt';a.click();log('export','bid-pack.txt');};
  ['tender','pname','pturn','pyears','pemd','pcats','pcerts','cost','margin','gst'].forEach(id=>{const el=$(id);if(el)el.addEventListener('input',()=>{if(approved){approved=false;$('approveState').textContent='Edited after approval — approve again to export.';}});});
  const ev=runEval();$('eval').innerHTML=`Extractor accuracy on ${SAMPLE_TENDERS.length} labelled sample tenders: <b>${ev.correct}/${ev.total} fields (${ev.accuracy}%)</b>`+
   ev.rows.map(r=>`<div>${r.id}: ${r.correct}/${r.of}</div>`).join('')+'<p class="note">Samples are seeded demo data, labelled as such. Paste a real tender text to analyse it — nothing leaves your browser.</p>';
  analyse();});
}
