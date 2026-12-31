export interface Building {
  id: string
  x: number
  y: number
  w: number
  h: number
  sideW: number
  roughColor: string
  litColor: string
  shadeColor: string
  roofColor: string
  roofType: 'flat' | 'penthouse' | 'tank' | 'gable' | 'spire'
  windowRows: number
  windowCols: number
  sketchDelay: number
  roughDelay: number
  detailDelay: number
}

export interface House {
  id: string
  x: number
  y: number
  w: number
  h: number
  roofH: number
  roughColor: string
  roofColor: string
  roofLitColor: string
  wallColor: string
  sketchDelay: number
  roughDelay: number
  detailDelay: number
}

export interface TreeCluster {
  id: string
  cx: number
  cy: number
  rx: number
  ry: number
  path: string
  shadowPath: string
  highlightBlobs: Array<{ cx: number; cy: number; rx: number; ry: number; color: string; opacity: number }>
  roughColor: string
  baseColor: string
  shadowColor: string
  sketchDelay: number
  roughDelay: number
  detailDelay: number
}

export interface CloudShape {
  id: string
  outlinePath: string
  shadowPath: string
  sketchDelay: number
  roughDelay: number
  detailDelay: number
}

// Deterministic PRNG so every render is 100% consistent
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Build an organic scalloped tree-crown path around (cx, cy) with radii (rx, ry)
function makeFoliagePath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  lobes: number,
  rand: () => number,
  taperTop = false
): string {
  const pts: Array<{ x: number; y: number }> = []
  for (let i = 0; i < lobes; i++) {
    const angle = (i / lobes) * Math.PI * 2 - Math.PI / 2
    const jitter = 0.84 + rand() * 0.34
    const topFactor = taperTop && Math.sin(angle) < 0 ? 0.68 + 0.32 * Math.abs(Math.sin(angle)) : 1
    const x = cx + Math.cos(angle) * rx * jitter * topFactor
    const y = cy + Math.sin(angle) * ry * jitter
    pts.push({ x, y })
  }
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i]
    const p2 = pts[(i + 1) % pts.length]
    const midX = (p1.x + p2.x) / 2
    const midY = (p1.y + p2.y) / 2
    const outX = midX + (midX - cx) * (0.18 + rand() * 0.14)
    const outY = midY + (midY - cy) * (0.18 + rand() * 0.14)
    d += ` Q ${outX.toFixed(1)} ${outY.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }
  return d + ' Z'
}

// Clouds in upper-left and upper-center sky
export const CLOUDS: CloudShape[] = [
  {
    id: 'cloud-1',
    outlinePath:
      'M -20 132 Q 24 98 78 106 Q 108 62 168 68 Q 214 42 268 74 Q 318 64 352 96 Q 402 98 424 128 Q 374 146 286 142 Q 186 150 92 142 Z',
    shadowPath:
      'M 12 134 Q 95 124 188 134 Q 282 126 392 130 Q 345 144 240 144 Q 112 148 12 134 Z',
    sketchDelay: 0.2,
    roughDelay: 6.15,
    detailDelay: 10.4,
  },
  {
    id: 'cloud-2',
    outlinePath:
      'M 235 104 Q 266 72 316 74 Q 350 48 408 62 Q 448 56 476 82 Q 528 84 548 108 Q 512 120 436 118 Q 332 124 235 104 Z',
    shadowPath:
      'M 258 104 Q 342 98 424 106 Q 488 102 536 108 Q 478 118 386 118 Q 302 118 258 104 Z',
    sketchDelay: 0.45,
    roughDelay: 6.3,
    detailDelay: 10.65,
  },
  {
    id: 'cloud-3',
    outlinePath:
      'M 50 184 Q 94 156 158 162 Q 204 142 264 156 Q 326 148 378 166 Q 446 154 510 168 Q 572 152 634 174 Q 684 176 724 196 Q 632 206 502 200 Q 334 206 168 198 Z',
    shadowPath:
      'M 78 188 Q 210 178 364 186 Q 530 180 698 194 Q 580 204 402 202 Q 212 202 78 188 Z',
    sketchDelay: 0.65,
    roughDelay: 6.45,
    detailDelay: 10.9,
  },
  {
    id: 'cloud-4',
    outlinePath:
      'M 642 154 Q 674 134 718 140 Q 752 126 792 142 Q 832 144 854 162 Q 802 170 732 168 Q 678 168 642 154 Z',
    shadowPath:
      'M 658 156 Q 730 154 838 160 Q 782 168 712 166 Z',
    sketchDelay: 0.8,
    roughDelay: 6.55,
    detailDelay: 11.1,
  },
]

// Tiny distant flying silhouettes (from the film's opening sky)
export const SKY_BIRDS = [
  { id: 'bird-1', d: 'M 738 46 Q 744 43 752 46 Q 745 48 738 46 Z' },
  { id: 'bird-2', d: 'M 926 52 Q 931 50 936 52 Q 931 53.5 926 52 Z' },
  { id: 'bird-3', d: 'M 1280 56 Q 1294 49 1310 56 Q 1296 60 1280 56 Z' },
  { id: 'bird-4', d: 'M 1250 112 Q 1256 110 1262 112 Q 1256 113.5 1250 112 Z' },
]

// Distant mountain ridges (Higashiyama & Kyoto basin)
export const MOUNTAINS = {
  farRidge:
    'M -10 245 Q 110 226 220 228 Q 340 218 422 200 Q 486 208 564 236 Q 684 226 820 222 Q 980 224 1148 232 Q 1230 244 1320 264 Q 1445 218 1550 224 L 1610 236 L 1610 430 L -10 430 Z',
  farRidgeLine:
    'M -10 245 Q 110 226 220 228 Q 340 218 422 200 Q 486 208 564 236 Q 684 226 820 222 Q 980 224 1148 232 Q 1230 244 1320 264 Q 1445 218 1550 224 L 1610 236',
  mainRidge:
    'M -10 186 Q 48 182 118 206 Q 210 228 310 228 Q 418 242 528 242 Q 652 206 782 212 Q 930 216 1068 250 Q 1182 280 1280 322 Q 1378 278 1478 276 Q 1545 278 1610 268 L 1610 445 L -10 445 Z',
  mainRidgeLine:
    'M -10 186 Q 48 182 118 206 Q 210 228 310 228 Q 418 242 528 242 Q 652 206 782 212 Q 930 216 1068 250 Q 1182 280 1280 322 Q 1378 278 1478 276 Q 1545 278 1610 268',
  foothillRidge:
    'M -10 302 Q 160 288 340 314 Q 540 302 740 322 Q 960 314 1180 342 Q 1390 310 1610 328 L 1610 445 L -10 445 Z',
  spires: [
    { id: 'mt-spire-1', x: 740, yTop: 194, yBot: 215 },
    { id: 'mt-spire-2', x: 1006, yTop: 202, yBot: 234 },
    { id: 'mt-spire-3', x: 1163, yTop: 205, yBot: 238 },
  ],
}

// Generate far city band (atmospheric horizon skyline)
function generateFarCity(): Building[] {
  const rand = mulberry32(202701)
  const list: Building[] = []
  let x = -8
  let idx = 0
  const roughPalette = ['#b4c3d8', '#a3b5ce', '#98abc6', '#c1cde0']
  const litPalette = ['#cad6e8', '#bdcce0', '#d6e1f0', '#aebfd6']
  const shadePalette = ['#8396b3', '#778aa8', '#8d9fba', '#6f82a0']

  while (x < 1605) {
    const w = 14 + Math.floor(rand() * 34)
    const isNearTower = Math.abs(x - 1182) < 42
    const h = isNearTower
      ? 28 + Math.floor(rand() * 36)
      : 22 + Math.floor(rand() * 68)
    const baseY = 468 + Math.floor(rand() * 14)
    const y = baseY - h
    const pIdx = Math.floor(rand() * roughPalette.length)
    list.push({
      id: `far-b-${idx}`,
      x,
      y,
      w,
      h,
      sideW: Math.max(4, Math.floor(w * 0.28)),
      roughColor: roughPalette[pIdx],
      litColor: litPalette[pIdx],
      shadeColor: shadePalette[pIdx],
      roofColor: '#dce6f4',
      roofType: rand() > 0.78 ? 'penthouse' : 'flat',
      windowRows: Math.max(2, Math.floor(h / 13)),
      windowCols: Math.max(2, Math.floor(w / 9)),
      sketchDelay: 1.05 + (x / 1600) * 1.45,
      roughDelay: 7.1 + (x / 1600) * 0.8,
      detailDelay: 11.2 + (x / 1600) * 1.1,
    })
    x += w - 3 + Math.floor(rand() * 6)
    idx++
  }
  return list
}

// Generate midground dense Kyoto cityscape
function generateMidCity(): Building[] {
  const rand = mulberry32(202702)
  const list: Building[] = []

  // Back row of midground city
  const rows = [
    { yBase: 545, minH: 48, maxH: 112, minW: 22, maxW: 58, delayOffset: 0 },
    { yBase: 604, minH: 38, maxH: 94, minW: 26, maxW: 72, delayOffset: 0.65 },
  ]

  const roughPalette = ['#9aa9be', '#8b9bb2', '#aebccf', '#7e8fa8', '#b8c4d4']
  const litPalette = ['#e4ebf5', '#d5dfed', '#c6d2e3', '#edf2f9', '#cbd5e4']
  const shadePalette = ['#606f87', '#526178', '#6e7e96', '#49576d', '#79889e']

  let idx = 0
  for (const row of rows) {
    let x = -10
    while (x < 1605) {
      const w = row.minW + Math.floor(rand() * (row.maxW - row.minW))
      const h = row.minH + Math.floor(rand() * (row.maxH - row.minH))
      const y = row.yBase - h + Math.floor(rand() * 14)
      const pIdx = Math.floor(rand() * roughPalette.length)
      const rtRoll = rand()
      const roofType: Building['roofType'] =
        rtRoll > 0.86
          ? 'spire'
          : rtRoll > 0.68
            ? 'penthouse'
            : rtRoll > 0.52
              ? 'tank'
              : rtRoll > 0.42
                ? 'gable'
                : 'flat'

      list.push({
        id: `mid-b-${idx}`,
        x,
        y,
        w,
        h: Math.max(24, h + 18),
        sideW: Math.max(7, Math.floor(w * (0.24 + rand() * 0.14))),
        roughColor: roughPalette[pIdx],
        litColor: litPalette[pIdx],
        shadeColor: shadePalette[pIdx],
        roofColor: '#f0f5fc',
        roofType,
        windowRows: Math.max(2, Math.floor(h / 12)),
        windowCols: Math.max(2, Math.floor((w * 0.72) / 8)),
        sketchDelay: 1.9 + row.delayOffset + (x / 1600) * 1.5,
        roughDelay: 7.45 + row.delayOffset * 0.4 + (x / 1600) * 0.85,
        detailDelay: 11.7 + row.delayOffset * 0.5 + (x / 1600) * 1.3,
      })
      x += w - 5 + Math.floor(rand() * 8)
      idx++
    }
  }
  return list
}

// Lower-midground residential roofs right behind the tree belt
function generateLowerCityRoofs(): House[] {
  const rand = mulberry32(202703)
  const list: House[] = []
  let x = -12
  let idx = 0
  const roofColors = ['#586270', '#667180', '#4c5664', '#707b8a']
  while (x < 1605) {
    const w = 36 + Math.floor(rand() * 44)
    const h = 24 + Math.floor(rand() * 20)
    const roofH = 12 + Math.floor(rand() * 11)
    const y = 602 + Math.floor(rand() * 28)
    const c = roofColors[Math.floor(rand() * roofColors.length)]
    list.push({
      id: `low-h-${idx}`,
      x,
      y,
      w,
      h,
      roofH,
      roughColor: '#758191',
      roofColor: c,
      roofLitColor: '#8d99a8',
      wallColor: '#bcc5d1',
      sketchDelay: 2.9 + (x / 1600) * 0.9,
      roughDelay: 7.9 + (x / 1600) * 0.55,
      detailDelay: 12.2 + (x / 1600) * 0.8,
    })
    x += w - 8 + Math.floor(rand() * 10)
    idx++
  }
  return list
}

// Mid-foreground lush green tree belt stretching across the full width
function generateMidTreeBelt(): TreeCluster[] {
  const rand = mulberry32(202704)
  const list: TreeCluster[] = []

  // Two overlapping rows: back darker canopy + front sunlit canopy
  const rows = [
    { yMin: 646, yMax: 678, rxMin: 36, rxMax: 66, ryMin: 28, ryMax: 44, isFront: false },
    { yMin: 678, yMax: 726, rxMin: 34, rxMax: 62, ryMin: 26, ryMax: 42, isFront: true },
  ]

  let idx = 0
  for (const row of rows) {
    let x = -15
    while (x < 1625) {
      const rx = row.rxMin + rand() * (row.rxMax - row.rxMin)
      const ry = row.ryMin + rand() * (row.ryMax - row.ryMin)
      const cy = row.yMin + rand() * (row.yMax - row.yMin)
      const path = makeFoliagePath(x, cy, rx, ry, 10, rand)
      const shadowPath = makeFoliagePath(x - rx * 0.14, cy + ry * 0.22, rx * 0.86, ry * 0.72, 8, rand)

      // Sunlit leaf dabs concentrated on top-right of each crown
      const highlightBlobs: TreeCluster['highlightBlobs'] = []
      const blobCount = row.isFront ? 5 : 4
      for (let b = 0; b < blobCount; b++) {
        const bx = x + (rand() * 0.8 - 0.18) * rx
        const by = cy - (0.1 + rand() * 0.55) * ry
        const brx = rx * (0.18 + rand() * 0.22)
        const bry = ry * (0.16 + rand() * 0.2)
        const sunRoll = rand()
        highlightBlobs.push({
          cx: bx,
          cy: by,
          rx: brx,
          ry: bry,
          color: sunRoll > 0.62 ? '#b6d65d' : sunRoll > 0.28 ? '#88b447' : '#69993c',
          opacity: 0.72 + rand() * 0.26,
        })
      }

      list.push({
        id: `mid-tree-${idx}`,
        cx: x,
        cy,
        rx,
        ry,
        path,
        shadowPath,
        highlightBlobs,
        roughColor: row.isFront ? '#5f8a3f' : '#4a7335',
        baseColor: row.isFront ? '#4e7c36' : '#3d662d',
        shadowColor: row.isFront ? '#2d4e24' : '#24401d',
        sketchDelay: (row.isFront ? 3.55 : 3.15) + (x / 1600) * 1.15,
        roughDelay: (row.isFront ? 8.3 : 8.05) + (x / 1600) * 0.75,
        detailDelay: (row.isFront ? 12.6 : 12.3) + (x / 1600) * 1.05,
      })

      x += rx * (1.05 + rand() * 0.35)
      idx++
    }
  }
  return list
}

// Foreground traditional Japanese houses (left and right of the central apartment)
function generateForegroundHouses(): House[] {
  const rand = mulberry32(202705)
  const list: House[] = []
  const zones = [
    { xStart: -15, xEnd: 700, yMin: 744, yMax: 836 },
    { xStart: 955, xEnd: 1360, yMin: 750, yMax: 835 },
  ]
  const roofPalette = ['#4b555c', '#5a646c', '#3f484f', '#656e75']
  const wallPalette = ['#9aa1a3', '#8b9194', '#adb2b0', '#7e8487']

  let idx = 0
  for (const z of zones) {
    // Back row then front row
    for (let layer = 0; layer < 2; layer++) {
      let x = z.xStart
      while (x < z.xEnd) {
        const w = 54 + Math.floor(rand() * 58)
        const h = 34 + Math.floor(rand() * 28)
        const roofH = 18 + Math.floor(rand() * 14)
        const y =
          (layer === 0 ? z.yMin : z.yMin + 42) + Math.floor(rand() * 28)
        list.push({
          id: `fg-h-${idx}`,
          x,
          y,
          w,
          h,
          roofH,
          roughColor: '#697278',
          roofColor: roofPalette[Math.floor(rand() * roofPalette.length)],
          roofLitColor: '#8d969c',
          wallColor: wallPalette[Math.floor(rand() * wallPalette.length)],
          sketchDelay: 4.15 + layer * 0.35 + (x / 1600) * 0.8,
          roughDelay: 8.75 + layer * 0.25 + (x / 1600) * 0.55,
          detailDelay: 12.9 + layer * 0.3 + (x / 1600) * 0.75,
        })
        x += w - 10 + Math.floor(rand() * 12)
        idx++
      }
    }
  }
  return list
}

// Foreground dramatic sunlit trees framing the bottom edges
function generateForegroundTrees(): TreeCluster[] {
  const rand = mulberry32(202706)
  const specs: Array<{
    cx: number
    cy: number
    rx: number
    ry: number
    taper?: boolean
    bright?: boolean
  }> = [
    // Bottom-left framing cluster
    { cx: 35, cy: 865, rx: 95, ry: 72, bright: true },
    { cx: 145, cy: 882, rx: 88, ry: 62, bright: true },
    { cx: 245, cy: 895, rx: 72, ry: 52 },
    // Left-center tall young sunlit tree spire
    { cx: 422, cy: 808, rx: 68, ry: 98, taper: true, bright: true },
    { cx: 465, cy: 868, rx: 74, ry: 64, bright: true },
    // Center-left sunlit bush
    { cx: 645, cy: 832, rx: 78, ry: 82, taper: true, bright: true },
    { cx: 705, cy: 882, rx: 64, ry: 48 },
    // Bottom-right sweeping golden-lit foliage
    { cx: 1185, cy: 845, rx: 92, ry: 86, bright: true },
    { cx: 1255, cy: 765, rx: 78, ry: 84, taper: true, bright: true },
    { cx: 1365, cy: 810, rx: 108, ry: 96, bright: true },
    { cx: 1495, cy: 730, rx: 112, ry: 118, taper: true, bright: true },
    { cx: 1565, cy: 825, rx: 118, ry: 112, bright: true },
    { cx: 1065, cy: 890, rx: 76, ry: 54 },
  ]

  return specs.map((s, i) => {
    const path = makeFoliagePath(s.cx, s.cy, s.rx, s.ry, 12, rand, Boolean(s.taper))
    const shadowPath = makeFoliagePath(
      s.cx - s.rx * 0.16,
      s.cy + s.ry * 0.24,
      s.rx * 0.85,
      s.ry * 0.72,
      10,
      rand
    )
    const highlightBlobs: TreeCluster['highlightBlobs'] = []
    for (let b = 0; b < 8; b++) {
      const bx = s.cx + (rand() * 0.95 - 0.3) * s.rx
      const by = s.cy - (0.05 + rand() * 0.65) * s.ry
      const brx = s.rx * (0.14 + rand() * 0.22)
      const bry = s.ry * (0.14 + rand() * 0.2)
      const r = rand()
      highlightBlobs.push({
        cx: bx,
        cy: by,
        rx: brx,
        ry: bry,
        color:
          s.bright && r > 0.55
            ? '#d9e87a'
            : r > 0.28
              ? '#b0d157'
              : '#7ea83e',
        opacity: 0.76 + rand() * 0.22,
      })
    }

    return {
      id: `fg-tree-${i}`,
      cx: s.cx,
      cy: s.cy,
      rx: s.rx,
      ry: s.ry,
      path,
      shadowPath,
      highlightBlobs,
      roughColor: '#76a442',
      baseColor: '#5c8c36',
      shadowColor: '#325622',
      sketchDelay: 4.75 + (i / specs.length) * 1.05,
      roughDelay: 9.1 + (i / specs.length) * 0.75,
      detailDelay: 13.3 + (i / specs.length) * 1.05,
    }
  })
}

export const FAR_CITY = generateFarCity()
export const MID_CITY = generateMidCity()
export const LOWER_CITY_ROOFS = generateLowerCityRoofs()
export const MID_TREE_BELT = generateMidTreeBelt()
export const FOREGROUND_HOUSES = generateForegroundHouses()
export const FOREGROUND_TREES = generateForegroundTrees()
