// Parses common GS1 element strings: AI (01) GTIN, (17) expiry, (10) lot, (21) serial.
// GS1 FNC1 separators are represented by ASCII GS (0x1D); scanners may return it literally.
export function parseGs1(raw){
 const value=String(raw||'').trim();const out={raw:value,gtin:null,expiryDate:null,lot:null,serial:null};if(!value)return out;
 const parenthesized=value.includes('(01)')||value.includes('(17)')||value.includes('(10)')||value.includes('(21)');
 if(parenthesized){
  const get=(ai,len)=>{const m=new RegExp('\\('+ai+'\\)([^()]*)').exec(value);return m?m[1].slice(0,len||undefined):null;};
  out.gtin=get('01',14);const exp=get('17',6);out.lot=get('10');out.serial=get('21');
  if(exp&&/^\d{6}$/.test(exp))out.expiryDate=expiry(exp);
  return out;
 }
 const s=value.replace(/\u001d/g,'|');
 if(s.startsWith('01')&&/^\d{14}/.test(s.slice(2)))out.gtin=s.slice(2,16);
 let rest=s.slice(out.gtin?16:0);
 if(rest.startsWith('17')&&/^\d{6}/.test(rest.slice(2))){out.expiryDate=expiry(rest.slice(2,8));rest=rest.slice(8);}
 if(rest.startsWith('|'))rest=rest.slice(1);
 if(rest.startsWith('10')){rest=rest.slice(2);const sep=rest.indexOf('|');out.lot=(sep<0?rest:rest.slice(0,sep)).slice(0,20);rest=sep<0?'':rest.slice(sep+1);}
 if(rest.startsWith('21'))out.serial=rest.slice(2,22);
 return out;
}
function expiry(exp){const yy=Number(exp.slice(0,2)),mm=Number(exp.slice(2,4)),dd=Number(exp.slice(4,6));if(mm<1||mm>12||dd>31)return null;return `20${String(yy).padStart(2,'0')}-${String(mm).padStart(2,'0')}-${String(dd||1).padStart(2,'0')}`;}
