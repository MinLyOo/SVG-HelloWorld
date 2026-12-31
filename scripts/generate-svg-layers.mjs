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

// Full native resolution of images/hello-world.jpg
const W = 2169
const H = 1220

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

// Step 1: Load original 2169x1220 image at 100% native resolution and seamlessly inpaint white text
async function prepareCleanImage() {
  const { data } = await sharp(SRC_IMAGE)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const orig = Buffer.from(data)
  const buf = Buffer.from(data)
  const mask = new Uint8Array(W * H)

  const boxes = [
    { name: 'title', x0: 508, x1: 1665, y0: 464, y1: 688, lumThresh: 204, satMax: 44 },
    { name: 'subtitle', x0: 657, x1: 1512, y0: 698, y1: 784, lumThresh: 200, satMax: 46 },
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

  const dilated = dilateMask(mask, W, H, 6)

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

// Step 2: Native 2169x1220 ultra-detailed black-ink edge map
async function buildSketchEdgePng(cleanPng) {
  const { data } = await sharp(cleanPng)
    .grayscale()
    .blur(0.4)
    .raw()
    .toBuffer({ resolveWithObject: true })

  const edges = Buffer.alloc(W * H * 3, 255)

  for (let y = 1; y < H - 1; y++) {
    const thresh = y < 275 ? 7.5 : y < 500 ? 5.2 : y < 850 ? 13.5 : 15.5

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

// Grouped Cutout builder for Stage 1 (sketch) and Stage 2 (rough)
function buildCutoutGroupedSvg(paths, srcW, srcH, mode) {
  const bands = Array.from({ length: 5 }, () => [[], [], [], []])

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
              return `<path d="${p.d}" fill="${p.fill}" stroke="${p.fill}"${tAttr}/>`
            })
            .join('')
          return `<g class="wave w-${bIdx}-${wIdx}">${items}</g>`
        })
        .join('\n')
      return `<g id="${groupIds[bIdx]}" class="svg-band band-${bIdx}">\n${wavesXml}\n</g>`
    })
    .join('\n')

  const strokeWrapStart = mode === 'sketch' ? '' : '<g stroke-width="0.6" stroke-linejoin="round">\n'
  const strokeWrapEnd = mode === 'sketch' ? '' : '\n</g>'

  const inner = needsScale
    ? `<g transform="scale(${scaleX},${scaleY})">\n${strokeWrapStart}${groupsXml}${strokeWrapEnd}\n</g>`
    : `${strokeWrapStart}${groupsXml}${strokeWrapEnd}`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">\n${inner}\n</svg>`
}

// Wrap exact-order Hierarchical.Stacked SVG cleanly with a smooth 20-zone feathered reveal <mask>
// so we preserve 100% of vtracer's ultra-dense hierarchical layers (10x detail!) with ZERO full-screen wipe!
function buildMaskedDetailSvg(rawSvg) {
  // Extract inner <path .../> content directly without altering painter's order
  const innerMatch = rawSvg.match(/<svg[^>]*>([\s\S]*)<\/svg>/)
  const innerPaths = innerMatch ? innerMatch[1].trim() : ''

  // Build 20 feathered mask tiles (5 depth rows x 4 horizontal columns) with outer edge bleed
  // so feGaussianBlur NEVER darkens or softens the canvas borders, and each tile sweeps left-to-right!
  const rowBounds = [
    [-80, 295],
    [265, 520],
    [490, 865],
    [835, 1010],
    [980, H + 80],
  ]
  const colW = W / 4
  const padX = 56

  const maskTiles = []
  for (let r = 0; r < 5; r++) {
    const [y0, y1] = rowBounds[r]
    for (let c = 0; c < 4; c++) {
      const x = c === 0 ? -80 : Math.round(c * colW - padX)
      const xEnd = c === 3 ? W + 80 : Math.round((c + 1) * colW + padX)
      const w = xEnd - x
      maskTiles.push(
        `<rect class="d-tile dt-${r}-${c}" x="${x}" y="${y0}" width="${w}" height="${y1 - y0}" fill="#ffffff"/>`
      )
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<defs>
  <filter id="mask-feather" x="-10%" y="-10%" width="120%" height="120%">
    <feGaussianBlur stdDeviation="22"/>
  </filter>
  <mask id="detail-reveal-mask" maskUnits="userSpaceOnUse">
    <rect x="-80" y="-80" width="${W + 160}" height="${H + 160}" fill="#000000"/>
    <g filter="url(#mask-feather)">
      ${maskTiles.join('\n      ')}
    </g>
  </mask>
</defs>
<g mask="url(#detail-reveal-mask)">
${innerPaths}
</g>
</svg>`
}

async function main() {
  console.log(`1. Preparing native ${W}x${H} clean inpainted image...`)
  const { cleanPng } = await prepareCleanImage()

  console.log('2. Generating Stage 1: Ultra-detailed 2169x1220 black-ink sketch SVG...')
  const edgePng = await buildSketchEdgePng(cleanPng)
  const sketchRawSvg = await vectorize(edgePng, {
    colorMode: ColorMode.Binary,
    hierarchical: Hierarchical.Stacked,
    filterSpeckle: 2,
    colorPrecision: 6,
    layerDifference: 16,
    mode: PathSimplifyMode.Polygon,
    cornerThreshold: 40,
    lengthThreshold: 2.0,
    maxIterations: 8,
    spliceThreshold: 40,
    pathPrecision: 0,
  })
  const sketchPaths = extractPaths(sketchRawSvg, W, H)
  const sketchSvg = buildCutoutGroupedSvg(sketchPaths, W, H, 'sketch')
  fs.writeFileSync(path.join(OUT_DIR, 'sketch.svg'), sketchSvg)
  console.log(
    `   sketch.svg: ${sketchPaths.length} paths, ${(sketchSvg.length / 1024).toFixed(1)} KB`
  )

  console.log('3. Generating Stage 2: Disjoint Cutout rough flat-color SVG...')
  const roughW = 640
  const roughH = 360
  const roughPng = await sharp(cleanPng)
    .resize(roughW, roughH, { kernel: 'lanczos3' })
    .median(3)
    .png()
    .toBuffer()

  const roughRawSvg = await vectorize(roughPng, {
    colorMode: ColorMode.Color,
    hierarchical: Hierarchical.Cutout,
    filterSpeckle: 14,
    colorPrecision: 5,
    layerDifference: 16,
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

  console.log(`4. Generating Stage 3: 10x ULTRA-FINE Hierarchical.Stacked native ${W}x${H} detail SVG...`)
  // Enhance crisp local clarity specifically on the back mountains (y: 200..540) so ridges & foliage shading are sharp, never blurry!
  const baseRaw = await sharp(cleanPng).removeAlpha().raw().toBuffer()
  const mtSharp = await sharp(cleanPng)
    .sharpen({ sigma: 1.4, m1: 1.4, m2: 2.6 })
    .modulate({ saturation: 1.06 })
    .removeAlpha()
    .raw()
    .toBuffer()
  const citySharp = await sharp(cleanPng)
    .sharpen({ sigma: 0.55, m1: 0.9, m2: 1.5 })
    .removeAlpha()
    .raw()
    .toBuffer()

  // Blend mountain-clarity band smoothly into the full image (y: 200..530)
  const merged = Buffer.from(citySharp)
  for (let y = 200; y <= 530; y++) {
    const fadeTop = Math.min(1, (y - 200) / 35)
    const fadeBot = Math.min(1, (530 - y) / 45)
    const alpha = fadeTop * fadeBot
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 3
      for (let c = 0; c < 3; c++) {
        merged[idx + c] = Math.round(citySharp[idx + c] * (1 - alpha) + mtSharp[idx + c] * alpha)
      }
    }
  }
  void baseRaw

  const detailPng = await sharp(merged, { raw: { width: W, height: H, channels: 3 } })
    .png()
    .toBuffer()

  const detailRawSvg = await vectorize(detailPng, {
    colorMode: ColorMode.Color,
    hierarchical: Hierarchical.Stacked,
    filterSpeckle: 1,
    colorPrecision: 8,
    layerDifference: 3,
    mode: PathSimplifyMode.Polygon,
    cornerThreshold: 22,
    lengthThreshold: 1.0,
    maxIterations: 12,
    spliceThreshold: 24,
    pathPrecision: 0,
  })

  const pathCount = (detailRawSvg.match(/<path\s/g) || []).length
  const detailSvg = buildMaskedDetailSvg(detailRawSvg)
  fs.writeFileSync(path.join(OUT_DIR, 'detail.svg'), detailSvg)
  console.log(
    `   detail.svg: ${pathCount} paths, ${(detailSvg.length / 1024 / 1024).toFixed(2)} MB`
  )

  // Render full preview + 1:1 zoomed crops from raw unmasked detail SVG for visual QA
  const fullPreview = await sharp(Buffer.from(detailRawSvg)).resize(1600, 900).png().toBuffer()
  await fs.promises.writeFile(path.join(SCRATCH_DIR, 'preview_stacked10x_full.png'), fullPreview)

  await sharp(fullPreview)
    .extract({ left: 120, top: 430, width: 640, height: 280 })
    .png()
    .toFile(path.join(SCRATCH_DIR, 'crop_stacked10x_buildings.png'))

  await sharp(fullPreview)
    .extract({ left: 260, top: 150, width: 900, height: 260 })
    .png()
    .toFile(path.join(SCRATCH_DIR, 'crop_stacked10x_mountains.png'))

  console.log('Done!')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
