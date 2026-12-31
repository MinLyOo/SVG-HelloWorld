import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {
  vectorize,
  ColorMode,
  Hierarchical,
  PathSimplifyMode,
} from '@neplex/vectorizer'

const ROOT = process.cwd()
const SRC_IMAGE = path.join(ROOT, 'images', 'hello-world.jpg')
const OUT_DIR = path.join(ROOT, 'public', 'svg')
const SCRATCH_DIR =
  'C:\\Users\\kee\\.gemini\\antigravity\\brain\\e3a68ccc-5c60-4e87-b075-81d03027522b\\scratch'

fs.mkdirSync(OUT_DIR, { recursive: true })
fs.mkdirSync(SCRATCH_DIR, { recursive: true })

const W = 1600
const H = 900

function dilateMask(src, w, h, passes) {
  let cur = new Uint8Array(src)
  for (let pass = 0; pass < passes; pass++) {
    const next = new Uint8Array(cur)
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        if (cur[y * w + x]) continue
        if (
          cur[y * w + (x - 1)] ||
          cur[y * w + (x + 1)] ||
          cur[(y - 1) * w + x] ||
          cur[(y + 1) * w + x]
        ) {
          next[y * w + x] = 1
        }
      }
    }
    cur = next
  }
  return cur
}

// Step 1: Load original 2169x1220 image at 1600x900 and seamlessly inpaint the white text
async function prepareCleanImage() {
  const { data } = await sharp(SRC_IMAGE)
    .resize(W, H, { kernel: 'lanczos3' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const orig = Buffer.from(data)
  const buf = Buffer.from(data)
  const mask = new Uint8Array(W * H)

  const boxes = [
    { name: 'title', x0: 375, x1: 1228, y0: 342, y1: 508, lumThresh: 205, satMax: 44 },
    { name: 'subtitle', x0: 485, x1: 1115, y0: 515, y1: 578, lumThresh: 202, satMax: 46 },
  ]

  for (const b of boxes) {
    for (let y = b.y0; y <= b.y1; y++) {
      for (let x = b.x0; x <= b.x1; x++) {
        const idx = (y * W + x) * 3
        const r = orig[idx]
        const g = orig[idx + 1]
        const bl = orig[idx + 2]
        const mx = Math.max(r, g, bl)
        const mn = Math.min(r, g, bl)
        const lum = 0.299 * r + 0.587 * g + 0.114 * bl
        if (lum >= b.lumThresh && mx - mn <= b.satMax) {
          mask[y * W + x] = 1
        }
      }
    }
  }

  const dilated = dilateMask(mask, W, H, 5)

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!dilated[y * W + x]) continue

      let xLeft = x - 1
      while (xLeft >= 0 && dilated[y * W + xLeft]) xLeft--
      let xRight = x + 1
      while (xRight < W && dilated[y * W + xRight]) xRight++

      const dL = xLeft >= 0 ? x - xLeft : 9999
      const dR = xRight < W ? xRight - x : 9999
      const dst = (y * W + x) * 3

      if (xLeft >= 0 && xRight < W) {
        const t = dL / (dL + dR)
        const iL = (y * W + xLeft) * 3
        const iR = (y * W + xRight) * 3
        for (let c = 0; c < 3; c++) {
          buf[dst + c] = Math.round(orig[iL + c] * (1 - t) + orig[iR + c] * t)
        }
      } else if (xLeft >= 0) {
        const iL = (y * W + xLeft) * 3
        buf[dst] = orig[iL]
        buf[dst + 1] = orig[iL + 1]
        buf[dst + 2] = orig[iL + 2]
      } else if (xRight < W) {
        const iR = (y * W + xRight) * 3
        buf[dst] = orig[iR]
        buf[dst + 1] = orig[iR + 1]
        buf[dst + 2] = orig[iR + 2]
      }
    }
  }

  const tmp = Buffer.from(buf)
  for (let iter = 0; iter < 8; iter++) {
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        if (!dilated[y * W + x]) continue
        const dst = (y * W + x) * 3
        const u = ((y - 1) * W + x) * 3
        const d = ((y + 1) * W + x) * 3
        const l = (y * W + (x - 1)) * 3
        const r = (y * W + (x + 1)) * 3
        for (let c = 0; c < 3; c++) {
          tmp[dst + c] = Math.round(
            buf[dst + c] * 0.2 +
              (buf[l + c] + buf[r + c]) * 0.3 +
              (buf[u + c] + buf[d + c]) * 0.1
          )
        }
      }
    }
    tmp.copy(buf)
  }

  const cleanPng = await sharp(buf, { raw: { width: W, height: H, channels: 3 } })
    .png()
    .toBuffer()

  return { cleanPng }
}

// Step 2: Generate ultra-crisp anime black-ink edge map (capturing faint back mountains & scattered clouds!)
async function buildSketchEdgePng(cleanPng) {
  const { data } = await sharp(cleanPng)
    .grayscale()
    .blur(0.65)
    .raw()
    .toBuffer({ resolveWithObject: true })

  const edges = Buffer.alloc(W * H * 3, 255)

  for (let y = 1; y < H - 1; y++) {
    // Upper sky / scattered clouds: 9.5; Back & main mountains: 7.5 (captures faint distant peaks & spires); City & trees: 21
    const thresh = y < 210 ? 9.5 : y < 370 ? 7.5 : 21

    for (let x = 1; x < W - 1; x++) {
      const tl = data[(y - 1) * W + (x - 1)]
      const t = data[(y - 1) * W + x]
      const tr = data[(y - 1) * W + (x + 1)]
      const l = data[y * W + (x - 1)]
      const r = data[y * W + (x + 1)]
      const bl = data[(y + 1) * W + (x - 1)]
      const b = data[(y + 1) * W + x]
      const br = data[(y + 1) * W + (x + 1)]

      const gx = -tl + tr - 2 * l + 2 * r - bl + br
      const gy = -tl - 2 * t - tr + bl + 2 * b + br
      const mag = Math.hypot(gx, gy) * 0.25

      if (mag > thresh) {
        const dst = (y * W + x) * 3
        edges[dst] = 20
        edges[dst + 1] = 24
        edges[dst + 2] = 32
      }
    }
  }

  return sharp(edges, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer()
}

function parsePathBounds(d, tx, ty) {
  let minX = Infinity
  let maxX = -Infinity
  let minY = Infinity
  let maxY = -Infinity
  const nums = d.match(/-?\d+(?:\.\d+)?/g)
  if (!nums || nums.length < 2) {
    return { minX: tx, maxX: tx, minY: ty, maxY: ty, cx: tx, cy: ty }
  }
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const x = parseFloat(nums[i]) + tx
    const y = parseFloat(nums[i + 1]) + ty
    if (x < minX) minX = x
    if (x > maxX) maxX = x
    if (y < minY) minY = y
    if (y > maxY) maxY = y
  }
  return {
    minX,
    maxX,
    minY,
    maxY,
    cx: (minX + maxX) * 0.5,
    cy: (minY + maxY) * 0.5,
  }
}

function extractPaths(svgText, srcW, srcH) {
  const pathRegex = /<path\s+([^>]+?)\/>/g
  const paths = []
  let m
  while ((m = pathRegex.exec(svgText)) !== null) {
    const attrs = m[1]
    const dMatch = attrs.match(/d="([^"]+)"/)
    const fillMatch = attrs.match(/fill="([^"]+)"/)
    const transMatch = attrs.match(/transform="translate\(([^,]+),([^)]+)\)"/)
    if (!dMatch) continue

    const d = dMatch[1]
    const fill = fillMatch ? fillMatch[1] : '#000000'
    const tx = transMatch ? parseFloat(transMatch[1]) : 0
    const ty = transMatch ? parseFloat(transMatch[2]) : 0

    const bounds = parsePathBounds(d, tx, ty)
    const ny = Math.max(0, Math.min(1, bounds.cy / srcH))
    const nx = Math.max(0, Math.min(1, bounds.cx / srcW))

    paths.push({ d, fill, tx, ty, nx, ny })
  }
  return paths
}

// Build non-overlapping Cutout SVG grouped cleanly into 5 depth bands + 4 horizontal waves!
// Because Hierarchical.Cutout generates disjoint shapes (NO full-canvas background rectangle!),
// every band & wave reveals ONLY its own region — zero full-screen pale-blue wipe!
function buildCutoutGroupedSvg(paths, srcW, srcH, mode) {
  // 5 depth bands:
  // 0: Sky & scattered upper-left clouds (ny < 0.23)
  // 1: Faint back mountains & main Higashiyama mountains (0.23 <= ny < 0.41)
  // 2: Kyoto cityscape & Kyoto Tower (0.41 <= ny < 0.69)
  // 3: Midground lush tree belt (0.69 <= ny < 0.81)
  // 4: Foreground neighborhood roofs, apartment & sunlit trees (ny >= 0.81)
  const bands = Array.from({ length: 5 }, () => [[], [], [], []]) // 5 bands x 4 horizontal waves

  for (const p of paths) {
    if (mode === 'sketch') {
      const f = p.fill.toLowerCase()
      if (f === '#ffffff' || f === '#fefefe' || f === '#fdfdfd') continue
    }
    const bandIdx =
      p.ny < 0.23 ? 0 : p.ny < 0.41 ? 1 : p.ny < 0.69 ? 2 : p.ny < 0.81 ? 3 : 4
    const waveIdx = Math.min(3, Math.floor(p.nx * 4))
    bands[bandIdx][waveIdx].push(p)
  }

  const scaleX = (W / srcW).toFixed(4)
  const scaleY = (H / srcH).toFixed(4)
  const needsScale = srcW !== W || srcH !== H

  const groupIds = ['band-sky', 'band-mountains', 'band-city', 'band-trees', 'band-foreground']

  const groupsXml = bands
    .map((waves, bIdx) => {
      const wavesXml = waves
        .map((wavePaths, wIdx) => {
          const items = wavePaths
            .map((p) => {
              const tAttr = p.tx || p.ty ? ` transform="translate(${p.tx},${p.ty})"` : ''
              if (mode === 'sketch') {
                return `<path d="${p.d}"${tAttr} pathLength="100"/>`
              }
              // Match thin stroke to fill to eliminate hairline antialiasing seams between Cutout tiles
              return `<path d="${p.d}" fill="${p.fill}" stroke="${p.fill}" stroke-width="0.75" stroke-linejoin="round"${tAttr}/>`
            })
            .join('\n')
          return `<g class="wave w-${bIdx}-${wIdx}">\n${items}\n</g>`
        })
        .join('\n')

      // Soften sky/cloud band slightly in detailed mode so upper-left clouds look airy & scattered!
      const filterAttr = mode === 'detail' && bIdx === 0 ? ' filter="url(#soft-sky-clouds)"' : ''
      return `<g id="${groupIds[bIdx]}" class="svg-band band-${bIdx}"${filterAttr}>\n${wavesXml}\n</g>`
    })
    .join('\n')

  const defsXml =
    mode === 'detail'
      ? `<defs><filter id="soft-sky-clouds" x="-2%" y="-2%" width="104%" height="104%"><feGaussianBlur stdDeviation="1.35"/></filter></defs>\n`
      : ''

  const inner = needsScale
    ? `<g transform="scale(${scaleX},${scaleY})">\n${groupsXml}\n</g>`
    : groupsXml

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">\n${defsXml}${inner}\n</svg>`
}

async function main() {
  console.log('1. Preparing 1600x900 clean inpainted image...')
  const { cleanPng } = await prepareCleanImage()

  console.log('2. Generating Stage 1: High-precision black-ink sketch SVG...')
  const edgePng = await buildSketchEdgePng(cleanPng)
  const sketchRawSvg = await vectorize(edgePng, {
    colorMode: ColorMode.Binary,
    hierarchical: Hierarchical.Stacked,
    filterSpeckle: 4,
    colorPrecision: 6,
    layerDifference: 16,
    mode: PathSimplifyMode.Spline,
    cornerThreshold: 55,
    lengthThreshold: 3.5,
    maxIterations: 8,
    spliceThreshold: 45,
    pathPrecision: 1,
  })
  const sketchPaths = extractPaths(sketchRawSvg, W, H)
  const sketchSvg = buildCutoutGroupedSvg(sketchPaths, W, H, 'sketch')
  fs.writeFileSync(path.join(OUT_DIR, 'sketch.svg'), sketchSvg)
  console.log(
    `   sketch.svg: ${sketchPaths.length} paths, ${(sketchSvg.length / 1024).toFixed(1)} KB`
  )

  console.log('3. Generating Stage 2: Cutout rough flat-color SVG (zero full-screen wipe)...')
  const roughW = 560
  const roughH = 315
  const roughPng = await sharp(cleanPng)
    .resize(roughW, roughH, { kernel: 'lanczos3' })
    .median(3)
    .png()
    .toBuffer()

  const roughRawSvg = await vectorize(roughPng, {
    colorMode: ColorMode.Color,
    hierarchical: Hierarchical.Cutout,
    filterSpeckle: 12,
    colorPrecision: 5,
    layerDifference: 18,
    mode: PathSimplifyMode.Spline,
    cornerThreshold: 60,
    lengthThreshold: 4.5,
    maxIterations: 6,
    spliceThreshold: 50,
    pathPrecision: 1,
  })
  const roughPaths = extractPaths(roughRawSvg, roughW, roughH)
  const roughSvg = buildCutoutGroupedSvg(roughPaths, roughW, roughH, 'rough')
  fs.writeFileSync(path.join(OUT_DIR, 'rough.svg'), roughSvg)
  console.log(
    `   rough.svg: ${roughPaths.length} paths, ${(roughSvg.length / 1024).toFixed(1)} KB`
  )

  console.log('4. Generating Stage 3: Hyper-fine crisp Cutout anime detail SVG (1600x900)...')
  const detailW = 1600
  const detailH = 900
  const detailPng = await sharp(cleanPng)
    .sharpen({ sigma: 0.65, m1: 0.9, m2: 1.5 })
    .png()
    .toBuffer()

  const detailRawSvg = await vectorize(detailPng, {
    colorMode: ColorMode.Color,
    hierarchical: Hierarchical.Cutout,
    filterSpeckle: 1,
    colorPrecision: 7,
    layerDifference: 7,
    mode: PathSimplifyMode.Spline,
    cornerThreshold: 34,
    lengthThreshold: 1.8,
    maxIterations: 12,
    spliceThreshold: 32,
    pathPrecision: 1,
  })
  const detailPaths = extractPaths(detailRawSvg, detailW, detailH)
  const detailSvg = buildCutoutGroupedSvg(detailPaths, detailW, detailH, 'detail')
  fs.writeFileSync(path.join(OUT_DIR, 'detail.svg'), detailSvg)
  console.log(
    `   detail.svg: ${detailPaths.length} paths, ${(detailSvg.length / 1024).toFixed(1)} KB`
  )

  await sharp(Buffer.from(roughSvg))
    .resize(960, 540)
    .png()
    .toFile(path.join(SCRATCH_DIR, 'preview_rough_cutout.png'))

  await sharp(Buffer.from(detailSvg))
    .resize(1280, 720)
    .png()
    .toFile(path.join(SCRATCH_DIR, 'preview_detail_cutout.png'))

  console.log('Done!')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
