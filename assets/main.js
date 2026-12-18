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
document.querySelector('[data-cv]').addEventListener('click', () => {
  if (!cv.querySelector('.cv-content').hasChildNodes()) {
    const content = document.querySelector('main').cloneNode(true)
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
