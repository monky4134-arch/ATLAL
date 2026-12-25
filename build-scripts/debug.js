const Prosody = require('../js/prosody.js');
const text = process.argv[2] || 'قِفَا نَبْكِ مِنْ ذِكْرَى حَبِيبٍ ومَنْزِلِ';
const words = text.split(' ');
let acc = '';
for (const w of words) {
  const d = Prosody.toDigits(w).digits;
  console.log(w.padEnd(12), d);
}
const r = Prosody.toDigits(text);
console.log('TOTAL', r.digits, r.digits.length);
console.log('NOTES', r.notes);
const M = Prosody.METERS.find(m => m.name === 'الطويل');
console.log('TAWIL sadr patterns sample:', M.sadr.map(s=>s.join('|')));
