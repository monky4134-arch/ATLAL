// Noted readings: places where the base edition's grammar or wording is questioned by
// the sources, and we deliberately do NOT touch it. Display only.
const fs = require('fs');
const F = JSON.parse(fs.readFileSync('/tmp/src/final.json', 'utf8'));

const READINGS = {
  74: '«المَاءِ» مجرورة في الطبعة. وكتب الإعراب تجعل «الماء» مفعولًا به منصوبًا («يسحّ الماء: يصبه» — فتح الكبير المتعال، ص152)، والنصب هو مقتضى المعنى. أُبقيت على ضبط الطبعة، ولم يُغيَّر ضبطٌ ولا حرف.',
};

F.verses.forEach(v => { if (READINGS[v.n]) v.reading = READINGS[v.n]; });
fs.writeFileSync('/tmp/src/final.json', JSON.stringify(F, null, 1));
fs.writeFileSync('/workspace/app/js/data.js', 'window.POEM = ' + JSON.stringify(F) + ';\n');
console.log('noted readings:', Object.keys(READINGS).join(','));
