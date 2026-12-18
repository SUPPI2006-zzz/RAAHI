import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const BASE_URL = 'http://localhost:5173'
const AFTER_DIR = 'C:/Users/supre/.gemini/antigravity/brain/af29d089-aaf8-4bdc-bbdc-67848355e526/scratch/after'
const VIDEO_DIR = 'C:/Users/supre/.gemini/antigravity/brain/af29d089-aaf8-4bdc-bbdc-67848355e526/scratch/videos'

fs.mkdirSync(AFTER_DIR, { recursive: true })
fs.mkdirSync(path.join(VIDEO_DIR, 'desktop'), { recursive: true })
fs.mkdirSync(path.join(VIDEO_DIR, 'mobile'), { recursive: true })

async function measureFrameTimings(page, frames = 45) {
  return page.evaluate((count) => {
    return new Promise((resolve) => {
      const deltas = []
      let last = performance.now()
      let i = 0
      function step(now) {
        deltas.push(now - last)
        last = now
        i += 1
        if (i >= count) {
          const sorted = [...deltas.slice(1)].sort((a, b) => a - b)
          const avg = sorted.reduce((s, v) => s + v, 0) / Math.max(1, sorted.length)
          resolve({
            sampleCount: sorted.length,
            avgFrameMs: Math.round(avg * 100) / 100,
            p95FrameMs: Math.round((sorted[Math.floor(sorted.length * 0.95)] || avg) * 100) / 100,
          })
          return
        }
        requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    })
  }, frames)
}

async function main() {
  const browser = await chromium.launch({ headless: true })

  // =========================================================
  // 1. DESKTOP E2E + RECORDING (1440x900)
  // =========================================================
  const desktopCtx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: path.join(VIDEO_DIR, 'desktop'), size: { width: 1280, height: 800 } },
  })
  const page = await desktopCtx.newPage()

  const pageErrors = []
  const failedRequests = []
  page.on('pageerror', (err) => pageErrors.push(err.message))
  page.on('response', (res) => {
    if (res.status() >= 400 && !res.url().includes('favicon')) {
      failedRequests.push(`${res.status()} ${res.url()}`)
    }
  })

  // Welcome animation (2-3s)
  await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1400)
  await page.screenshot({ path: path.join(AFTER_DIR, 'after_desktop_welcome.png') })
  await page.waitForTimeout(1200)

  // Explore Campus + Search + Building Selection + Modes
  await page.getByRole('link', { name: /Explore Campus/i }).click()
  await page.waitForSelector('.leaflet-container', { timeout: 10000 })
  const frameStats = await measureFrameTimings(page, 45)

  await page.getByRole('searchbox', { name: /Search campus buildings/i }).fill('library')
  await page.waitForTimeout(350)
  await page.locator('button', { hasText: 'Central Library' }).first().click()
  await page.getByRole('button', { name: 'Set as Start' }).first().waitFor({ timeout: 5000 })
  await page.waitForTimeout(300)
  await page.screenshot({ path: path.join(AFTER_DIR, 'after_desktop_explore.png') })

  await page.getByRole('radio', { name: 'Blueprint' }).click()
  await page.waitForTimeout(350)
  await page.screenshot({ path: path.join(AFTER_DIR, 'after_desktop_explore_blueprint.png') })
  await page.getByRole('radio', { name: 'Graph' }).click()
  await page.waitForTimeout(350)
  await page.getByRole('radio', { name: 'Campus' }).click()

  // Navigate + Route Construction + Replay + Blocked e02
  await page.goto(`${BASE_URL}/navigate`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: /Find Route/i }).click()
  await page.getByText('334 m').first().waitFor({ timeout: 8000 })
  await page.getByText('360 m').first().waitFor({ timeout: 5000 })
  await page.getByText('370 m').first().waitFor({ timeout: 5000 })

  await page.getByRole('button', { name: /Preview Journey/i }).click()
  await page.getByText(/SIMULATED ROUTE PREVIEW/i).first().waitFor({ timeout: 5000 })
  await page.waitForTimeout(600)
  await page.screenshot({ path: path.join(AFTER_DIR, 'after_desktop_navigate_replay.png') })
  await page.getByRole('button', { name: /Pause replay/i }).click()
  await page.getByRole('button', { name: /Exit route preview/i }).click()

  await page.getByRole('button', { name: 'Block e02' }).click()
  await page.getByRole('button', { name: /Find Route/i }).click()
  await page.getByText('420 m').first().waitFor({ timeout: 8000 })

  // Algorithm Lab: Dijkstra, BFS, DFS
  await page.goto(`${BASE_URL}/algorithm-lab`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: /Run DIJKSTRA/i }).click()
  await page.getByText('334 m').first().waitFor({ timeout: 8000 })
  await page.getByRole('button', { name: 'Next step' }).click()
  await page.getByRole('button', { name: 'Next step' }).click()
  await page.screenshot({ path: path.join(AFTER_DIR, 'after_desktop_algorithm_lab.png') })

  await page.getByRole('radio', { name: 'BFS' }).click()
  await page.getByRole('button', { name: /Run BFS/i }).click()
  await page.getByText('370 m').first().waitFor({ timeout: 8000 })

  await page.getByRole('radio', { name: 'DFS' }).click()
  await page.getByRole('button', { name: /Run DFS/i }).click()
  await page.getByText('911 m').first().waitFor({ timeout: 8000 })

  // Theme Transformation + Light Atlas screenshot
  await page.goto(`${BASE_URL}/settings`, { waitUntil: 'networkidle' })
  await page.getByRole('radio', { name: 'Light' }).click()
  await page.goto(`${BASE_URL}/explore`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(300)
  await page.screenshot({ path: path.join(AFTER_DIR, 'after_desktop_light_theme.png') })

  await page.goto(`${BASE_URL}/settings`, { waitUntil: 'networkidle' })
  await page.getByRole('radio', { name: 'Reduced' }).click()
  const rmAttr = await page.evaluate(() => document.documentElement.getAttribute('data-reduced-motion'))
  await page.getByRole('radio', { name: 'Dark' }).click()
  await page.getByRole('radio', { name: 'Full Motion' }).click()

  // Responsive check across all 8 widths
  const widths = [1920, 1440, 1366, 1024, 768, 430, 390, 360]
  const overflowReport = []
  for (const w of widths) {
    await page.setViewportSize({ width: w, height: 844 })
    await page.goto(`${BASE_URL}/explore`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(200)
    const dims = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }))
    overflowReport.push({ width: w, ...dims, ok: dims.scrollWidth <= dims.innerWidth })
  }

  const desktopVideoPath = await page.video()?.path()
  await desktopCtx.close()

  // =========================================================
  // 2. MOBILE E2E + RECORDING (390x844)
  // =========================================================
  const mobileCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    recordVideo: { dir: path.join(VIDEO_DIR, 'mobile'), size: { width: 390, height: 844 } },
  })
  const mPage = await mobileCtx.newPage()
  await mPage.goto(`${BASE_URL}/explore`, { waitUntil: 'networkidle' })
  await mPage.waitForSelector('.leaflet-container', { timeout: 10000 })
  await mPage.waitForTimeout(300)
  await mPage.screenshot({ path: path.join(AFTER_DIR, 'after_mobile_explore_390.png') })

  const mobileVideoPath = await mPage.video()?.path()
  await mobileCtx.close()

  await browser.close()

  console.log(JSON.stringify({
    frameStats,
    rmAttr,
    overflowReport,
    pageErrors,
    failedRequests,
    desktopVideoPath,
    mobileVideoPath,
  }, null, 2))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
