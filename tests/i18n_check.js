// Checks the page's texts (I18N in tools/template.html): no key is defined twice in a language (the later one would silently replace
// the first, as happened to the payment label in 1.30), FI and EN have the same keys, and every data-i key exists.
//     node tests/i18n_check.js tools/template.html
let bad = 0; const fail = (...a) => { bad++; console.log(...a); };
const fs=require('fs');const s=fs.readFileSync(process.argv[2],'utf8');
const i=s.indexOf('const I18N');let p=s.indexOf('{',i)+1;
function skipStr(q,k){for(k++;k<s.length;k++){if(s[k]==='\\'){k++;continue}if(q==='`'&&s[k]==='$'&&s[k+1]==='{'){let d=1;k+=2;for(;d;k++){if(s[k]==='{')d++;else if(s[k]==='}')d--;else if("'\"`".includes(s[k]))k=skipStr(s[k],k)}k--;continue}if(s[k]===q)return k}}
function obj(start){const keys={};let d=0,k=start,ek=true;for(;;k++){const c=s[k];if("'\"`".includes(c)){if(d===0&&ek){const e=skipStr(c,k);const n=s.slice(k+1,e);if(/^\s*:/.test(s.slice(e+1,e+9))){(keys[n]??=[]).push(e);ek=false}k=e}else k=skipStr(c,k);continue}
 if(c==='/'&&s[k+1]==='/'){k=s.indexOf('\n',k);continue}if(c==='/'&&s[k+1]==='*'){k=s.indexOf('*/',k)+1;continue}
 if('{[('.includes(c))d++;else if('}])'.includes(c)){if(d===0)return{keys,end:k};d--}else if(c===','&&d===0)ek=true;
 else if(d===0&&ek&&/[\w$]/.test(c)){const m=/^[\w$]+/.exec(s.slice(k));k+=m[0].length-1;if(/^\s*:/.test(s.slice(k+1,k+9))){(keys[m[0]]??=[]).push(k);ek=false}}}}
const out={};for(const L of ['fi','en']){const mm=new RegExp('\\n'+L+': *\\{').exec(s.slice(p-1));const a=p-1+mm.index;const r=obj(s.indexOf('{',a)+1);out[L]=Object.keys(r.keys);for(const [n,v] of Object.entries(r.keys))if(v.length>1)fail(L,'DUPLICATE',n,v.map(x=>'rivi '+s.slice(0,x).split('\n').length+': '+s.slice(x+1,x+70).replace(/\n/g,' ')).join('  ||  '));p=r.end}
for (const [a, b] of [['fi', 'en'], ['en', 'fi']]) { const x = out[a].filter(k => !out[b].includes(k)); if (x.length) fail('only in', a + ':', x.join(', ')); }
const used = [...s.matchAll(/data-i(?:-label)?="([\w]+)"/g)].map(m => m[1]), miss = [...new Set(used)].filter(k => !out.fi.includes(k));
if (miss.length) fail('used but missing:', miss.join(', '));
console.log(bad ? bad + ' problem(s)' : out.fi.length + ' texts in both languages, OK'); process.exit(bad ? 1 : 0);
