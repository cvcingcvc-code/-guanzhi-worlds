/** Verify scroll, chapter cue and page turn in the smallest presentation views. */
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { local, launch, diagnostics } from './serve.mjs'

const [root, output] = process.argv.slice(2)
assert(root && output, 'Provide the extracted portfolio root and an output folder')
await mkdir(output, {recursive: true})
const server = await local({directory: resolve(root)})
let browser
try {
  browser = await launch()
  const evidence = {browser: browser.version(), screens: {}}
  for (const [name, width, height] of [['low',412,605], ['thin',568,320], ['small',320,700]]) {
    const page = await browser.newPage({viewport: {width, height}, isMobile: true, hasTouch: true, locale: 'zh-CN'})
    const errors = diagnostics(page)
    const client = await page.context().newCDPSession(page)
    await page.goto(server.origin + '/screen/#defense/13')
    const at = key => page.locator(key)
    await at('#page').evaluate(el => el.decode())
    await at('#outline').tap()
    const notes = at('aside section')
    await notes.waitFor({state:'visible'})
    await page.evaluate(() => document.fonts.ready)
    const state = () => notes.evaluate(el => ({
      top: el.scrollTop, limit: el.scrollHeight - el.clientHeight,
      cue: el.querySelector('#cue').textContent,
      clipped: el.querySelector('#cue').getBoundingClientRect().bottom > el.getBoundingClientRect().bottom,
      windowY: scrollY, route: location.hash
    }))
    const start = await state()
    assert.equal(start.route, '#defense/13')
    assert.equal(start.top, 0)
    assert(start.cue)
    if (name === 'small') assert(!start.clipped && start.limit === 0)
    else assert(start.limit > 0 && start.clipped)
    const touch = (type, y, rect) => client.send('Input.dispatchTouchEvent', {
      type, touchPoints: type === 'touchEnd' ? [] : [{x: rect.x + rect.width / 2, y: rect.y + y}]
    })
    async function readThrough(first, file) {
      let end = first, strokes = 0
      const box = await notes.boundingBox()
      while (end.top < end.limit - 1 && strokes < 10) {
        await touch('touchStart', box.height - 6, box)
        for (let i = 1; i <= 9; i++) await touch('touchMove', box.height - 6 - (box.height - 12) * i / 9, box)
        await touch('touchEnd', 0, box)
        await page.waitForFunction(y => document.querySelector('aside section').scrollTop > y, end.top, {timeout: 3000})
        await notes.evaluate(el => new Promise(resolve => {
          let last = -1, stable = 0
          function frame() {
            stable = el.scrollTop === last ? stable + 1 : 0
            last = el.scrollTop
            if (stable >= 4) resolve()
            else requestAnimationFrame(frame)
          }
          requestAnimationFrame(frame)
        }))
        end = await state()
        strokes++
      }
      assert(!end.clipped && end.top >= end.limit - 1 && end.windowY === 0)
      assert.equal(end.route, first.route)
      assert.equal(end.cue, first.cue)
      await page.screenshot({path: join(output, name + '-' + file + '.png')})
      return {start: first, strokes, end}
    }
    const movie = await readThrough(start, 'cue')
    await at('#next').tap()
    await page.waitForURL('**/#defense/14')
    const next = await state()
    assert.equal(next.top, 0)
    assert.match(next.cue, /三维/)
    const demo = await readThrough(next, 'demo')
    await at('#prev').tap()
    await page.waitForURL('**/#defense/13')
    assert.deepEqual(await state(), start)
    assert.deepEqual(errors, [])
    evidence.screens[name] = {width, height, movie, demo, errors}
    await page.close()
  }
  await writeFile(join(output, 'notes.json'), JSON.stringify(evidence, null, 2) + '\n')
} finally {
  if (browser) await browser.close()
  server.close()
}
