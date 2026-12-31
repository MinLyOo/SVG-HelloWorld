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

const W = 1280
const H = 720

function dilateMask(src, passes) {
  let cur = new Uint8Array(src)
  for (let pass = 0; pass < passes; pass++) {
    const next = new Uint8Array(cur)
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        if (cur[y * W + x]) continue
        if (
          cur[y * W + (x - 1)] ||
          cur[y * W + (x + 1)] ||
          cur[(y - 1) * W + x] ||
          cur[(y + 1) * W + x]
        ) {
          next[y * W + x] = 1
        }
      }
    }
    cur = next
  }
  return cur
}

// Step 1: Load & resize original image, detect & cleanly inpaint the white text
async function prepareCleanImage() {
  const { data } = await sharp(SRC_IMAGE)
    .resize(W, H, { kernel: 'lanczos3' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const orig = Buffer.from(data)
  const buf = Buffer.from(data)
  const mask = new Uint8Array(W * H)

  // Tight bounding boxes for the two text lines in 1280x720 coordinates
  const boxes = [
    { name: 'title', x0: 300, x1: 982, y0: 274, y1: 406, lumThresh: 205, satMax: 44 },
    { name: 'subtitle', x0: 388, x1: 892, y0: 412, y1: 462, lumThresh: 202, satMax: 46 },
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

  // Dilate by 4px to completely swallow white anti-aliased halos & tiny counter remnants
  const dilated = dilateMask(mask, 4)

  // Horizontal-first clean inpainting (strictly reading ONLY unmasked pixels!)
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

  // Smooth masked regions with 8 diffusion passes for seamless mountain/city continuity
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

  await fs.promises.writeFile(path.join(SCRATCH_DIR, 'clean_kyoto.png'), cleanPng)
  return { cleanPng }
}

// Step 2: Generate crisp anime black-ink line-art edge map for Stage 1 (黑线白描)
async function buildSketchEdgePng(cleanPng) {
  const { data } = await sharp(cleanPng)
    .grayscale()
    .blur(0.8)
    .raw()
    .toBuffer({ resolveWithObject: true })

  const edges = Buffer.alloc(W * H * 3, 255)

  for (let y = 1; y < H - 1; y++) {
    const thresh = y < 170 ? 11 : y < 290 ? 17 : 23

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

  const edgePng = await sharp(edges, { raw: { width: W, height: H, channels: 3 } })
    .png()
    .toBuffer()

  await fs.promises.writeFile(path.join(SCRATCH_DIR, 'sketch_edges.png'), edgePng)
  return edgePng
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

    const mCoord = d.match(/M\s*(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)/)
    const ax = (mCoord ? parseFloat(mCoord[1]) : 0) + tx
    const ay = (mCoord ? parseFloat(mCoord[2]) : 0) + ty

    const ny = Math.max(0, Math.min(1, ay / srcH))
    const nx = Math.max(0, Math.min(1, ax / srcW))

    paths.push({ d, fill, tx, ty, nx, ny })
  }
  return paths
}

// Group paths into 5 depth bands (Sky -> Mountains -> City -> Mid Trees -> Foreground)
function buildGroupedSvg(paths, srcW, srcH, mode) {
  const bands = [[], [], [], [], []]

  for (const p of paths) {
    if (mode === 'sketch') {
      const f = p.fill.toLowerCase()
      if (f === '#ffffff' || f === '#fefefe' || f === '#fdfdfd') continue
    }
    const bandIdx =
      p.ny < 0.24 ? 0 : p.ny < 0.41 ? 1 : p.ny < 0.69 ? 2 : p.ny < 0.81 ? 3 : 4
    bands[bandIdx].push(p)
  }

  const scaleX = (1280 / srcW).toFixed(4)
  const scaleY = (720 / srcH).toFixed(4)
  const needsScale = srcW !== 1280 || srcH !== 720

  const groupIds = ['band-sky', 'band-mountains', 'band-city', 'band-trees', 'band-foreground']
  const groupsXml = bands
    .map((band, idx) => {
      const items = band
        .map((p) => {
          const tAttr = p.tx || p.ty ? ` transform="translate(${p.tx},${p.ty})"` : ''
          if (mode === 'sketch') {
            return `<path d="${p.d}"${tAttr} pathLength="100"/>`
          }
          return `<path d="${p.d}" fill="${p.fill}"${tAttr}/>`
        })
        .join('\n')
      return `<g id="${groupIds[idx]}" class="svg-band band-${idx}">\n${items}\n</g>`
    })
    .join('\n')

  const inner = needsScale
    ? `<g transform="scale(${scaleX},${scaleY})">\n${groupsXml}\n</g>`
    : groupsXml

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice">\n${inner}\n</svg>`
}

async function main() {
  console.log('1. Preparing clean inpainted image...')
  const { cleanPng } = await prepareCleanImage()

  console.log('2. Generating Stage 1: Black-ink sketch SVG...')
  const edgePng = await buildSketchEdgePng(cleanPng)
  const sketchRawSvg = await vectorize(edgePng, {
    colorMode: ColorMode.Binary,
    hierarchical: Hierarchical.Stacked,
    filterSpeckle: 5,
    colorPrecision: 6,
    layerDifference: 16,
    mode: PathSimplifyMode.Spline,
    cornerThreshold: 60,
    lengthThreshold: 4.0,
    maxIterations: 8,
    spliceThreshold: 45,
    pathPrecision: 1,
  })
  const sketchPaths = extractPaths(sketchRawSvg, W, H)
  const sketchSvg = buildGroupedSvg(sketchPaths, W, H, 'sketch')
  fs.writeFileSync(path.join(OUT_DIR, 'sketch.svg'), sketchSvg)
  console.log(
    `   sketch.svg: ${sketchPaths.length} paths, ${(sketchSvg.length / 1024).toFixed(1)} KB`
  )

  console.log('3. Generating Stage 2: Rough flat-color SVG...')
  const roughW = 480
  const roughH = 270
  // Slight posterization via median filter keeps broad, flat painterly color blocks
  const roughPng = await sharp(cleanPng)
    .resize(roughW, roughH, { kernel: 'lanczos3' })
    .median(3)
    .png()
    .toBuffer()

  const roughRawSvg = await vectorize(roughPng, {
    colorMode: ColorMode.Color,
    hierarchical: Hierarchical.Stacked,
    filterSpeckle: 14,
    colorPrecision: 5,
    layerDifference: 15,
    mode: PathSimplifyMode.Spline,
    cornerThreshold: 65,
    lengthThreshold: 5.0,
    maxIterations: 6,
    spliceThreshold: 55,
    pathPrecision: 1,
  })
  const roughPaths = extractPaths(roughRawSvg, roughW, roughH)
  const roughSvg = buildGroupedSvg(roughPaths, roughW, roughH, 'color')
  fs.writeFileSync(path.join(OUT_DIR, 'rough.svg'), roughSvg)
  console.log(
    `   rough.svg: ${roughPaths.length} paths, ${(roughSvg.length / 1024).toFixed(1)} KB`
  )

  console.log('4. Generating Stage 3: High-fidelity detailed SVG...')
  const detailW = 1024
  const detailH = 576
  const detailPng = await sharp(cleanPng)
    .resize(detailW, detailH, { kernel: 'lanczos3' })
    .png()
    .toBuffer()

  const detailRawSvg = await vectorize(detailPng, {
    colorMode: ColorMode.Color,
    hierarchical: Hierarchical.Stacked,
    filterSpeckle: 4,
    colorPrecision: 6,
    layerDifference: 14,
    mode: PathSimplifyMode.Spline,
    cornerThreshold: 55,
    lengthThreshold: 3.5,
    maxIterations: 10,
    spliceThreshold: 45,
    pathPrecision: 1,
  })
  const detailPaths = extractPaths(detailRawSvg, detailW, detailH)
  const detailSvg = buildGroupedSvg(detailPaths, detailW, detailH, 'color')
  fs.writeFileSync(path.join(OUT_DIR, 'detail.svg'), detailSvg)
  console.log(
    `   detail.svg: ${detailPaths.length} paths, ${(detailSvg.length / 1024).toFixed(1)} KB`
  )

  await sharp(Buffer.from(roughSvg)).resize(960, 540).png().toFile(path.join(SCRATCH_DIR, 'preview_rough.png'))
  await sharp(Buffer.from(detailSvg)).resize(960, 540).png().toFile(path.join(SCRATCH_DIR, 'preview_detail.png'))

  console.log('Done!')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
