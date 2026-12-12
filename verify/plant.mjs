// Proves page.mjs can fail: plants one mistake at a time in a copy of
// index.html and checks page.mjs rejects every copy.
//   node verify/plant.mjs
// Exit 1 if any plant gets through. Not needed to run the site.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const base = fs.readFileSync(path.join(HERE, '..', 'index.html'), 'utf8');
// Empty (so reported STALE) unless both markers are still there, in order.
const between = (a, b) => { const i = base.indexOf(a), j = base.indexOf(b); return i >= 0 && j > i ? base.slice(i, j) : ''; };

const PLANTS = {
  'title off by one word': ['title:"Resilience and recovery"', 'title:"Resilience and recoveries"'],   // re-aimed at Security+ V7, 12 Dec 2026
  'domain weight wrong': ['{id:"1.0", name:"Security Operations", weight:34}', '{id:"1.0", name:"Security Operations", weight:33}'],
  'checklist word not in the doc': ['checklist:["SIEM","EDR",', 'checklist:["SIEM","EDR","SPF, DKIM and DMARC",'],
  'objective renumbered': ['{id:"4.1", domain:"4.0", title:"Computing resources"', '{id:"4.9", domain:"4.0", title:"Computing resources"'],   // re-aimed at Security+ V7
  'objective dropped': [between('      {id:"3.3", domain:"3.0", title:"Implement incident response techniques"', '      {id:"4.1", domain:"4.0", title:"Explain the importance of vulnerability management'), ''],
  'unconfirmed caution switched off': ['name: "CompTIA Security+ (SY0-701)",\n    numbersUnconfirmed: true,', 'name: "CompTIA Security+ (SY0-701)",\n    numbersUnconfirmed: false,'],
  'CySA+ back on the CS0-003 key': ['"cysa-v4"', '"cysa"', true],
  'Security+ left disabled': ['<option value="secplus-v7">', '<option value="secplus-v7" disabled>'],
  'Security+ V7 title off by one word': ['title:"Malicious activity"', 'title:"Malicious activities"'],
  'Security+ V7 checklist word not in the doc': ['checklist:["Segmentation","Access control",', 'checklist:["Segmentation","Microsegmentation","Access control",'],
  'Security+ named V8 again': ['>CompTIA Security+ (SY0-701)</option>', '>CompTIA Security+ (V8)</option>'],
  'Security+ pass mark wrong': ['  "secplus-v7": 750,', '  "secplus-v7": 700,'],
  'script error in the plan': ["function buildStudyAction(o){\n", "function buildStudyAction(o){\n  if(o.title.includes('AI')) throw new Error('planted');\n"],
  'checklist cut short on the day card': ['const checklistHtml = (o.checklist||[]).map(', 'const checklistHtml = (o.checklist||[]).slice(0,3).map(', true],
  'CySA+ title back in the doc wording': ['title:"Summarize the incident response process"', 'title:"Outline the incident response process"'],
  'CySA+ scenario objective marked recall': ['title:"Analyze data to prioritize and mitigate vulnerabilities", roi:true, confuse:true, kind:"scenario"', 'title:"Analyze data to prioritize and mitigate vulnerabilities", roi:true, confuse:true, kind:"recall"'],
  'CySA+ caution back to the whole bank': ['unconfirmedIds: ["1.5","1.6"],', 'numbersUnconfirmed: true,'],
  'CySA+ caution forgets 1.6': ['unconfirmedIds: ["1.5","1.6"]', 'unconfirmedIds: ["1.5"]'],
  'pasted score report not read': ['raw.match(/\\d\\.\\d/g)', 'raw.match(/^\\d\\.\\d/gm)'],
  'header name reverted': ['<div class="brand">Shane&rsquo;s Retake Planner</div>', '<div class="brand">RETAKE OPS PLANNER</div>'],
  'page title reverted': ['<title>Shane&rsquo;s Retake Planner — CWP</title>', '<title>Retake Ops Planner — CWP</title>'],
  'Core 2 left disabled': ['<option value="aplus-1202">', '<option value="aplus-1202" disabled>'],
  'Core 2 pass mark wrong': ['  "aplus-1202": 700,', '  "aplus-1202": 675,'],
  'Network+ weight wrong': ['{id:"5.0", name:"Network Troubleshooting", weight:24}', '{id:"5.0", name:"Network Troubleshooting", weight:22}'],
  'Network+ checklist word not in the doc': ['checklist:["Unicast","Multicast","Anycast","Broadcast"]', 'checklist:["Unicast","Multicast","Anycast","Broadcast","Geocast"]'],
  'Network+ objective dropped': [between('      {id:"3.3", domain:"3.0", title:"Change management"', '      {id:"3.4", domain:"3.0", title:"Configuration management"'), ''],
  'Network+ caution switched off': ['name: "CompTIA Network+ (N10-009)",\n    numbersUnconfirmed: true,', 'name: "CompTIA Network+ (N10-009)",\n    numbersUnconfirmed: false,'],
  'footer removed': [between('<footer class="site-footer">', '<div id="storage-warning"'), ''],
  'footer in the short form': ['Cyber Warrior Program &mdash; built by an instructor, for students, to make certification study more interactive. For educational purposes only.', 'For educational purposes only.'],
};

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'planner-plant-'));
const file = path.join(dir, 'index.html');
let missed = 0;
const ONLY = (process.argv.find(x => x.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
for (const [name, [from, to, all]] of Object.entries(PLANTS)) {
  if (ONLY.length && !ONLY.includes(name)) continue;
  if (!from || !base.includes(from)) { console.log(`STALE  ${name}: its target text is no longer in index.html`); missed++; continue; }
  fs.writeFileSync(file, all ? base.split(from).join(to) : base.replace(from, to));
  let out = '', code = 0;
  try { out = execFileSync('node', [path.join(HERE, 'page.mjs'), file], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (e) { out = String(e.stdout || ''); code = e.status || 1; }
  const why = (out.split('\n').find(l => l.startsWith('  - ')) || out.trim().split('\n')[0] || '').trim();
  console.log(`${code ? 'CAUGHT' : 'MISSED'} ${name.padEnd(36)} ${why.slice(0, 120)}`);
  if (!code) missed++;
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(missed ? `${missed} plant(s) got through` : `all ${Object.keys(PLANTS).length} plants caught`);
process.exit(missed ? 1 : 0);
