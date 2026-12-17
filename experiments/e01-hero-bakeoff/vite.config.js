import {readFileSync, existsSync} from 'node:fs'
import {defineConfig} from 'vite'

const data = JSON.parse(readFileSync('../../data/menu.draft.json','utf8'))
const biz = JSON.parse(readFileSync('../../data/business.json','utf8'))
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
const priceOf = i => Object.values(i.prices||{}).filter(v => typeof v === 'number')

// Egg Brûlée trio: copy describes only what is visible in the photos (draft, owner to confirm)
const series = data.categories.find(c => c.id === 'vietnamese-egg-brulee-series')
const trioMeta = {
  'vietnamese-egg-brulee-series-vietnamese-eggspresso':{img:'/trio-eggspresso.webp',line:'Espresso under egg cream and a torched sugar crust.'},
  'vietnamese-egg-brulee-series-matcha-egg-brulee':{img:'/trio-matcha.webp',line:'Iced matcha and milk under egg cream and a torched sugar crust.'},
  'vietnamese-egg-brulee-series-cocoa-egg-brulee':{img:'/trio-cocoa.webp',line:'Cocoa with chocolate streaks under egg cream and a torched sugar crust.'},
}
const trio = series.items.map(i => {
  const m = trioMeta[i.id], p = priceOf(i)
  return `<li><img src="${m.img}" alt="${esc(i.name)}" width="600" height="760" loading="lazy">`+
    `<h3>${esc(i.name)}</h3><p class="line">${esc(m.line)}</p>`+
    (p.length ? `<p class="price">₱${Math.min(...p)}</p>` : '')+`</li>`
}).join('')

// Full-menu index from real data: groups, item counts, lowest known price
const order = ['Coffee','Hot drinks','Matcha','Milk tea','Frappes','Refreshers','Other drinks','Snacks','Sandwiches','Meals']
const index = order.map(g => {
  const items = data.categories.filter(c => c.group === g).flatMap(c => c.items)
  if (!items.length) return ''
  const prices = items.flatMap(priceOf)
  const slug = g.toLowerCase().replace(/\s+/g,'-')
  return `<li><a href="/menu#${slug}"><span class="name">${esc(g)}</span><span class="lead" aria-hidden="true"></span>`+
    `<span class="meta">${items.length} items${prices.length ? `, from ₱${Math.min(...prices)}` : ''}</span></a></li>`
}).join('')

const total = data.categories.reduce((n,c)=>n+c.items.length,0), cats = data.categories.length
const menuSection = `<section id="menu" class="series" tabindex="-1">
  <header class="series-head"><h2>The Egg Brûlée Series</h2><p>Three drinks, each finished with a torched sugar crust.</p></header>
  <ul class="trio">${trio}</ul>
  <div class="index">
    <div><h2>The full menu</h2><p class="index-sub">${total} items across ${cats} categories, from iced espresso to rice meals.</p></div>
    <div><ul>${index}</ul><a class="cta" href="/menu">Open the full menu</a></div>
  </div>
  <small class="note">Preview. Prices and descriptions are drafts.</small>
</section>`

const day = biz.hours.find(h => !h.closed)
const t = s => { const [h,m] = s.split(':').map(Number); return `${(h%12)||12}${m ? ':'+String(m).padStart(2,'0') : ''} ${h<12?'AM':'PM'}` }
const visitSection = `<section id="visit" class="visit" tabindex="-1">
  <h2>Visit</h2>
  <dl>
    <div><dt>Address</dt><dd>${esc(biz.address.street)}, ${esc(biz.address.district)}<br>${esc(biz.address.city)}, ${esc(biz.address.province)}</dd></div>
    <div><dt>Hours</dt><dd>${day.days[0]}–${day.days[day.days.length-1]}, ${t(day.open)}–${t(day.close)}<br>Closed Sunday</dd></div>
    <div><dt>Order</dt><dd>Dine in, pick up or delivery<br><a href="${esc(biz.messenger)}" rel="noopener">Message us on Facebook</a></dd></div>
  </dl>
  <small class="note">Preview. Hours and contact details are placeholders.</small>
</section>`

const fonts = existsSync('node_modules/@fontsource-variable/jost')
const model = existsSync('node_modules/@react-three/fiber')
export default defineConfig({
  plugins:[{
    name:'hero-template',
    transformIndexHtml:{order:'pre', handler:html => html
      .replace('<!--hero-->',readFileSync('src/hero.html','utf8'))
      .replace('<!--menu-->',menuSection)
      .replace('<!--visit-->',visitSection)
      .replace('<!--fonts-->',fonts ? '<link rel="stylesheet" href="/src/fonts.css">' : '')}
  }],
  resolve:{alias:model ? {} : {'./studio':'/src/unavailable.ts'}},
  build:{rollupOptions:{input:['index.html','photo.html','3d.html']}}
})
