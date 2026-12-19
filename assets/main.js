const cv = document.getElementById('cv')
const frame = document.querySelector('.frame')
const visitorMap = frame.querySelector('.visitor-map')
const singleColumn = matchMedia('(max-width: 860px)')
function placeVisitorMap() {
  const container = frame.querySelector(singleColumn.matches ? 'main' : '.identity')
  if (visitorMap.parentElement !== container) container.append(visitorMap)
}
placeVisitorMap()
singleColumn.addEventListener('change', placeVisitorMap)

const mapLink = visitorMap.querySelector('.map-link')
const mapImage = mapLink.querySelector('img')
const skipMap = () => { mapLink.textContent = 'View visitor statistics ↗' }
if (location.hostname === 'wxzhu.me' && navigator.globalPrivacyControl !== true && navigator.doNotTrack !== '1') {
  mapImage.addEventListener('error', skipMap, {once: true})
  mapImage.src = mapImage.dataset.src
} else {
  skipMap()
}


const viewer = document.getElementById('figure-viewer')
const figureWindow = document.getElementById('figure-window')
const figure = figureWindow.querySelector('img')
const zoom = viewer.querySelector('[data-zoom]')
const dismiss = viewer.querySelector('[data-dismiss]')
function sizeFigure(large, focus = 0) {
  figureWindow.classList.toggle('enlarged', large)
  zoom.textContent = large ? 'Fit to window' : 'Zoom in'
  figureWindow.scrollTo((figureWindow.scrollWidth - figureWindow.clientWidth) * focus, 0)
}
function toggleZoom(event) {
  const focus = event.target === figure ? event.offsetX / figure.clientWidth : 0
  sizeFigure(!figureWindow.classList.contains('enlarged'), focus)
}
const methods = document.querySelectorAll('main .method')
for (const button of methods) {
  button.addEventListener('click', event => {
    const image = button.querySelector('img')
    const focus = event.target === image ? event.offsetX / image.clientWidth : 0
    viewer.querySelector('h2').textContent = button.dataset.method + ' · Figure ' + button.dataset.figure
    figure.dataset.panels = button.dataset.panels
    figure.src = image.src
    figure.alt = image.alt
    viewer.showModal()
    const mobile = matchMedia('(max-width: 680px)').matches
    const panels = Number(button.dataset.panels)
    sizeFigure(mobile, mobile && panels > 1 ? Math.round(focus * (panels - 1)) / (panels - 1) : 0)
  })
}
zoom.addEventListener('click', toggleZoom)
figure.addEventListener('click', toggleZoom)
dismiss.addEventListener('click', () => viewer.close())
viewer.addEventListener('click', event => {if (event.target === viewer) viewer.close()})
document.querySelectorAll('main .paper').forEach((paper, index) => {
  const control = paper.querySelector('[data-panel="citation"]')
  const citation = paper.querySelector('[data-content="citation"]')
  citation.id = 'paper-' + index + '-citation'
  control.setAttribute('aria-controls', citation.id)
  control.addEventListener('click', () => {
    citation.hidden = !citation.hidden
    control.setAttribute('aria-expanded', String(!citation.hidden))
  })
  const status = citation.querySelector('[role="status"]')
  let clearStatus
  citation.querySelector('[data-copy-citation]').addEventListener('click', async () => {
    const bib = citation.querySelector('pre')
    try {
      await navigator.clipboard.writeText(bib.textContent)
      status.textContent = 'Copied'
    } catch {
      const selection = window.getSelection()
      selection.selectAllChildren(bib)
      status.textContent = 'Selected for manual copy'
    }
    clearTimeout(clearStatus)
    clearStatus = setTimeout(() => {status.textContent = ''}, 2400)
  })
})
// Keep the CV's original text links separate from the homepage badges.
const cvResources = Array.from(document.querySelectorAll('main .paper-actions'), row => {
  const original = Array.from(row.querySelectorAll('a'), a => a.cloneNode(true))
  const review = row.querySelector('a[href^="https://openreview.net/forum"]')
  const arxiv = row.querySelector('a[href^="https://arxiv.org/abs/"]')
  const code = row.querySelector('a[href^="https://github.com/"]')
  const citation = row.querySelector('[data-panel="citation"]')

  function badge(control, label, detail) {
    const name = document.createElement('span')
    name.textContent = label
    control.replaceChildren(name)
    if (detail) {
      const value = document.createElement('span')
      value.textContent = detail
      control.append(' ', value)
      control.setAttribute('aria-label', label+' '+detail)
    }
    return control
  }

  const source = review ? badge(review, 'OpenReview') : badge(arxiv, 'arXiv', arxiv.pathname.split('/').pop())
  row.replaceChildren(source)
  if (code) row.append(badge(code, 'GitHub', 'Code'))
  row.append(badge(citation, 'BibTeX'))
  return original
})

document.querySelector('[data-cv]').addEventListener('click', () => {
  if (!cv.querySelector('.cv-content').hasChildNodes()) {
    const content = document.querySelector('main').cloneNode(true)
    content.querySelector('.service').remove()
    content.querySelectorAll('.paper-actions').forEach((row,i)=>row.replaceChildren(...cvResources[i]))
    content.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'))
    content.querySelectorAll('.paper-extra, .paper-actions button, .method, .visitor-map, .news, .beyond, .collaboration').forEach(node => node.remove())
    cv.querySelector('.cv-content').append(...content.childNodes)
    cv.querySelector('#cvtitle').after(document.querySelector('.identity .emails').cloneNode(true))
    const links = cv.querySelector('.cv-links')
    document.querySelectorAll('.social a').forEach(link => links.append(link.cloneNode(true)))
  }
  cv.showModal()
  cv.scrollTop = 0
})
cv.querySelector('[data-close]').addEventListener('click', () => cv.close())
cv.querySelector('[data-print]').addEventListener('click', () => window.print())
cv.addEventListener('click', event => {if (event.target === cv) cv.close()})

;(() => {
  const bar = document.querySelector('.masthead')
  const frame = document.querySelector('.frame')
  const nav = bar.querySelector('.section-nav')
  const marker = nav.querySelector('.nav-marker')
  const main = document.querySelector('.frame > main')
  const profile = document.querySelector('.identity')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const chapters = [...nav.querySelectorAll('a')].map(link => {
    const el = document.getElementById(link.hash.slice(1))
    el.tabIndex = -1
    return {link, el}
  })
  const clamp = (v, high=1) => Math.max(0, Math.min(high, v))
  const ease = v => v*v*(3-2*v)
  let active, pending, ceiling, view, lastY, tick, resetTimer
  let needsLayout = true

  function pointTo(chapter) {
    if (chapter !== active) {
      active?.link.removeAttribute('aria-current')
      active?.el.classList.remove('is-current')
      chapter.link.setAttribute('aria-current','location')
      chapter.el.classList.add('is-current')
      active = chapter
    }
    marker.style.setProperty('--left',chapter.x+'px')
    marker.style.setProperty('--length',chapter.w)
  }

  // Use the layout positions, not the translated visual positions. Read only
  // on a geometry change (including BibTeX expansion and map relocation).
  function measure(){
    ceiling = bar.offsetHeight
    view = innerHeight - ceiling
    frame.style.setProperty('--rail-height',profile.offsetHeight+'px')
    lastY = Math.max(0,document.scrollingElement.scrollHeight-innerHeight)
    const base = main.getBoundingClientRect().top + scrollY + main.clientTop
    const margin = Math.max(36,clamp(view*.055,44) + 4)
    const left = nav.getBoundingClientRect().left
    for (const c of chapters) {
      const box = c.link.getBoundingClientRect()
      c.x = box.left - left
      c.w = box.width
      c.top = base + c.el.offsetTop
      c.height = c.el.offsetHeight
      c.target = clamp(c.top-ceiling-margin,lastY)
      c.last = NaN
    }
    chapters[0].target = 0
    // Give each short closing section its own stop without padding the page.
    for (let i=chapters.length-2; i>0; i--) {
      const c=chapters[i]
      const next=chapters[i+1]
      const space=Math.min(88,view*.13,Math.max(0,view-c.height-2*margin))
      c.target = Math.max(0, Math.min(c.target,next.target-space))
    }
    chapters.forEach((c,i) => {
      const gap = i ? c.target-chapters[i-1].target : 0
      c.at = c.target - Math.min(view*.23, gap*.48)
      if(i===chapters.length-1) c.at = c.target-Math.min(56,gap*.4)
    })
    needsLayout=false
  }

  function render(){
    tick=0
    const changed = needsLayout
    if (changed) measure()
    const y = clamp(scrollY,lastY)
    let next = chapters[0]
    for (const c of chapters) if (y >= c.at && y>0) next = c
    if(pending) next=pending
    if(changed || active!==next) pointTo(next)
    if(reduce.matches) return

    const top = y + ceiling
    const bottom = top + view
    main.style.setProperty('--veil',clamp((top-chapters[0].top+66)/36))
    for(const c of chapters) {
      // Long sections have a neutral middle. The last section reaches full
      // opacity before the end of the document even on a tall display.
      const entry = Math.max(1,Math.min(view*.32,248,lastY+innerHeight-c.top-36))
      const exit = Math.min(view*.265,212,c.height)
      // Keep text already on the first screen legible at rest.
      const initial = ease(clamp((innerHeight-c.top-6)/44))
      const entering = (1-initial)*(1 - ease(clamp((bottom-c.top-8)/entry)))
      const leaving = 1 - ease(clamp((c.top+c.height-top-4)/exit))
      const phase = entering-leaving
      if (Math.abs(phase-c.last)<.0002 && phase!==0) continue
      if (phase===c.last) continue
      c.last = phase
      c.el.style.setProperty('--lift',(phase*Math.min(40,view*.06)).toFixed(2)+'px')
      c.el.style.setProperty('--presence',(1-Math.abs(phase)).toFixed(3))
      c.el.style.setProperty('--rule-length',(1-.9*entering-.35*leaving).toFixed(3))
    }
  }
  function schedule(){
    if(!tick) tick=requestAnimationFrame(render)
  }
  function layout(){needsLayout=true; schedule()}
  function release(){clearTimeout(resetTimer); pending=null; schedule()}
  function onScroll(){
    if(pending) {
      clearTimeout(resetTimer)
      resetTimer=setTimeout(release,160)
    }
    schedule()
  }

  function go(c,instant=false){
    if(needsLayout) measure()
    pending=c
    pointTo(c)
    window.scrollTo({top:c.target,behavior:instant||reduce.matches?'instant':'smooth'})
    onScroll()
  }
  function fromAddress(){
    const c=chapters.find(c=>c.link.hash===location.hash)
    if(c || !location.hash) go(c||chapters[0],true)
  }

  bar.addEventListener('click',event=>{
    const link=event.target.closest('a')
    if(!link || event.button!==0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    const c=chapters.find(c=>c.link.hash===link.hash)
    if(!c)return
    event.preventDefault()
    if(location.hash!==link.hash) history.pushState(null,'',link.hash)
    c.el.focus({preventScroll:true})
    go(c)
  })
  addEventListener('hashchange',fromAddress)
  for(const type of ['wheel','touchstart','keydown']){
    addEventListener(type,()=>{if(pending)release()},{passive:true})
  }
  addEventListener('scroll',onScroll,{passive:true})
  addEventListener('resize',layout)
  addEventListener('pageshow',layout)
  reduce.addEventListener('change',layout)
  const sizes=new ResizeObserver(layout)
  for(const node of [main,bar,profile,nav,...chapters.map(c=>c.el)]) sizes.observe(node)
  render()
  document.fonts.ready.then(()=>{
    layout()
    if(location.hash)fromAddress()
    requestAnimationFrame(()=>nav.classList.add('nav-ready'))
  })
})()
