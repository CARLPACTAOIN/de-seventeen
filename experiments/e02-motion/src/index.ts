import './style.css';
const studies = [
  ['hinge', 'Dark to cream', 'Baseline / Fade the counter into cream.', 'Parchment opens / Stretch the paper inside the seal.', 'Cooling / Let the amber light settle into oat and cream.'],
  ['torch', 'Torch reveal', 'Wipe / Burn across the letters from the left.', 'Nozzle / Radiate heat from the baseline and each crust.'],
  ['type', 'Type × object', 'Depth / Slide the invitation behind the cup.', 'Caught light / Carry a single glint across type and glass.']
];
document.querySelector('main')!.innerHTML = `<p>De Seventeen Brew Haven</p><h1>Motion studies</h1>` +
 studies.map(([page,title,...items],i) => `<section><h2>E${i+2} · ${title}</h2><div>${items.map((item,j)=>{
   const v = 'abc'[j];
   return `<a href="/${page}.html?v=${v}">${v.toUpperCase()} &nbsp; ${item}</a>`;
 }).join('')}</div></section>`).join('');
