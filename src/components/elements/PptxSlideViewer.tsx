'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { getImageBlob } from '@/lib/imageStorage'
import { listZipEntries, readZipBytes, readZipText } from '@/lib/officePreview'
import { NO_DRAG } from './useCanEdit'

const EMU_TO_PX = 96 / 914400

interface Box {
  x: number
  y: number
  w: number
  h: number
}

interface TextRun {
  text: string
  fontSizePt?: number
  bold?: boolean
  italic?: boolean
  underline?: boolean
  color?: string
  fontFamily?: string
}

interface TextParagraph {
  align: 'left' | 'center' | 'right' | 'justify'
  bullet?: string
  spaceBeforePt?: number
  spaceAfterPt?: number
  runs: TextRun[]
}

interface SlidePic {
  kind: 'pic'
  box: Box
  src: string
}

interface SlideShape {
  kind: 'shape'
  box: Box
  fill?: string
  borderColor?: string
  borderWidthPx?: number
  vAlign: 'top' | 'middle' | 'bottom'
  paragraphs: TextParagraph[]
}

interface TableCell {
  fill?: string
  borderTop?: string
  borderBottom?: string
  borderLeft?: string
  borderRight?: string
  vAlign: 'top' | 'middle' | 'bottom'
  paragraphs: TextParagraph[]
  colSpan?: number
  rowSpan?: number
}

interface SlideTable {
  kind: 'table'
  box: Box
  colWidths: number[]
  rows: { height: number; cells: TableCell[] }[]
}

type SlideItem = SlidePic | SlideShape | SlideTable

interface ParsedSlide {
  background: string
  bgImage?: string
  items: SlideItem[]
}

interface ParsedPresentation {
  width: number
  height: number
  slides: ParsedSlide[]
  objectUrls: string[]
}

type ThemeColors = Record<string, string>

function resolveZipRelTarget(basePart: string, target: string): string {
  if (target.startsWith('/')) return target.slice(1)
  const dir = basePart.includes('/') ? basePart.slice(0, basePart.lastIndexOf('/')) : ''
  const parts = (dir ? `${dir}/${target}` : target).split('/')
  const out: string[] = []
  for (const p of parts) {
    if (!p || p === '.') continue
    if (p === '..') out.pop()
    else out.push(p)
  }
  return out.join('/')
}

function relsPathFor(part: string): string {
  const idx = part.lastIndexOf('/')
  if (idx < 0) return `_rels/${part}.rels`
  return `${part.slice(0, idx)}/_rels/${part.slice(idx + 1)}.rels`
}

function parseXml(xml: string | null): Document | null {
  if (!xml || typeof DOMParser === 'undefined') return null
  try {
    return new DOMParser().parseFromString(xml, 'application/xml')
  } catch {
    return null
  }
}

function childElements(el: Element | null | undefined, localName?: string): Element[] {
  if (!el) return []
  const out: Element[] = []
  for (let i = 0; i < el.children.length; i++) {
    const c = el.children[i]
    if (!localName || c.localName === localName) out.push(c)
  }
  return out
}

function firstChild(el: Element | null | undefined, localName: string): Element | undefined {
  if (!el) return undefined
  for (let i = 0; i < el.children.length; i++) {
    if (el.children[i].localName === localName) return el.children[i]
  }
  return undefined
}

function parseThemeColors(themeDoc: Document | null): ThemeColors {
  const map: ThemeColors = {
    dk1: '#111111',
    lt1: '#ffffff',
    dk2: '#1f2937',
    lt2: '#f3f4f6',
    tx1: '#111111',
    bg1: '#ffffff',
    tx2: '#374151',
    bg2: '#f5f2eb',
    accent1: '#e04f33',
    accent2: '#3b82f6',
    accent3: '#10b981',
    accent4: '#f59e0b',
    accent5: '#8b5cf6',
    accent6: '#6b7280',
  }
  if (!themeDoc) return map
  const clrScheme = themeDoc.getElementsByTagNameNS('*', 'clrScheme')[0]
  if (!clrScheme) return map
  for (const child of childElements(clrScheme)) {
    const srgb = firstChild(child, 'srgbClr')
    const sys = firstChild(child, 'sysClr')
    const val = srgb?.getAttribute('val') || sys?.getAttribute('lastClr') || sys?.getAttribute('val')
    if (val && /^[0-9a-f]{6}$/i.test(val)) {
      map[child.localName] = `#${val}`
    }
  }
  map.tx1 = map.dk1
  map.bg1 = map.lt1
  map.tx2 = map.dk2
  map.bg2 = map.lt2
  return map
}

function applyLumModOff(hex: string, lumMod?: number, lumOff?: number): string {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return hex
  let r = parseInt(clean.slice(0, 2), 16)
  let g = parseInt(clean.slice(2, 4), 16)
  let b = parseInt(clean.slice(4, 6), 16)
  const mod = lumMod !== undefined ? lumMod / 100000 : 1
  const off = lumOff !== undefined ? (lumOff / 100000) * 255 : 0
  r = Math.min(255, Math.max(0, Math.round(r * mod + off)))
  g = Math.min(255, Math.max(0, Math.round(g * mod + off)))
  b = Math.min(255, Math.max(0, Math.round(b * mod + off)))
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`
}

function parseColor(fillOrColorEl: Element | undefined, theme: ThemeColors): string | undefined {
  if (!fillOrColorEl) return undefined
  const srgb = firstChild(fillOrColorEl, 'srgbClr') || (fillOrColorEl.localName === 'srgbClr' ? fillOrColorEl : undefined)
  if (srgb) {
    const val = srgb.getAttribute('val')
    if (val && /^[0-9a-f]{6}$/i.test(val)) {
      const alphaEl = firstChild(srgb, 'alpha')
      if (alphaEl) {
        const a = Number(alphaEl.getAttribute('val') || 100000) / 100000
        const r = parseInt(val.slice(0, 2), 16)
        const g = parseInt(val.slice(2, 4), 16)
        const b = parseInt(val.slice(4, 6), 16)
        return `rgba(${r}, ${g}, ${b}, ${a})`
      }
      return `#${val}`
    }
  }
  const scheme = firstChild(fillOrColorEl, 'schemeClr') || (fillOrColorEl.localName === 'schemeClr' ? fillOrColorEl : undefined)
  if (scheme) {
    const key = scheme.getAttribute('val') || ''
    let base = theme[key] || theme.tx1
    const lumMod = firstChild(scheme, 'lumMod')?.getAttribute('val')
    const lumOff = firstChild(scheme, 'lumOff')?.getAttribute('val')
    if (lumMod || lumOff) {
      base = applyLumModOff(base, lumMod ? Number(lumMod) : undefined, lumOff ? Number(lumOff) : undefined)
    }
    const alphaEl = firstChild(scheme, 'alpha')
    if (alphaEl && base.startsWith('#')) {
      const a = Number(alphaEl.getAttribute('val') || 100000) / 100000
      const r = parseInt(base.slice(1, 3), 16)
      const g = parseInt(base.slice(3, 5), 16)
      const b = parseInt(base.slice(5, 7), 16)
      return `rgba(${r}, ${g}, ${b}, ${a})`
    }
    return base
  }
  return undefined
}

function parseXfrm(spPr: Element | undefined): Box | null {
  if (!spPr) return null
  const xfrm = spPr.localName === 'xfrm' ? spPr : firstChild(spPr, 'xfrm')
  if (!xfrm) return null
  const off = firstChild(xfrm, 'off')
  const ext = firstChild(xfrm, 'ext')
  if (!off || !ext) return null
  const x = Number(off.getAttribute('x') || 0) * EMU_TO_PX
  const y = Number(off.getAttribute('y') || 0) * EMU_TO_PX
  const w = Number(ext.getAttribute('cx') || 0) * EMU_TO_PX
  const h = Number(ext.getAttribute('cy') || 0) * EMU_TO_PX
  if (!(w > 0) || !(h > 0)) return null
  return { x, y, w, h }
}

function parseParagraphs(txBody: Element | undefined, theme: ThemeColors, defaultColor?: string, defaultSizePt = 14): TextParagraph[] {
  if (!txBody) return []
  const lstStyle = firstChild(txBody, 'lstStyle')
  const lvl1DefRPr = firstChild(firstChild(lstStyle, 'lvl1pPr'), 'defRPr')
  const paras: TextParagraph[] = []

  for (const p of childElements(txBody, 'p')) {
    const pPr = firstChild(p, 'pPr')
    const algnRaw = pPr?.getAttribute('algn')
    const align: TextParagraph['align'] =
      algnRaw === 'ctr' ? 'center' : algnRaw === 'r' ? 'right' : algnRaw === 'just' ? 'justify' : 'left'
    const buChar = firstChild(pPr, 'buChar')?.getAttribute('char') || undefined
    const defRPr = firstChild(pPr, 'defRPr') || lvl1DefRPr

    const runs: TextRun[] = []
    for (const child of childElements(p)) {
      if (child.localName === 'r') {
        const rPr = firstChild(child, 'rPr')
        const tEl = firstChild(child, 't')
        const text = tEl?.textContent ?? ''
        if (!text) continue
        const szAttr = rPr?.getAttribute('sz') || defRPr?.getAttribute('sz')
        const bAttr = rPr?.getAttribute('b') || defRPr?.getAttribute('b')
        const iAttr = rPr?.getAttribute('i') || defRPr?.getAttribute('i')
        const uAttr = rPr?.getAttribute('u')
        const solidFill = firstChild(rPr, 'solidFill') || firstChild(defRPr, 'solidFill')
        const color = parseColor(solidFill, theme) || defaultColor
        const latin = firstChild(rPr, 'latin')?.getAttribute('typeface') || firstChild(defRPr, 'latin')?.getAttribute('typeface')
        runs.push({
          text,
          fontSizePt: szAttr ? Number(szAttr) / 100 : defaultSizePt,
          bold: bAttr === '1' || bAttr === 'true',
          italic: iAttr === '1' || iAttr === 'true',
          underline: !!uAttr && uAttr !== 'none',
          color,
          fontFamily: latin && !latin.startsWith('+') ? latin : undefined,
        })
      } else if (child.localName === 'br') {
        runs.push({ text: '\n' })
      }
    }
    paras.push({ align, bullet: buChar, runs })
  }
  return paras
}

function parseRels(relsDoc: Document | null, partPath: string): Map<string, string> {
  const map = new Map<string, string>()
  if (!relsDoc) return map
  for (const rel of childElements(relsDoc.documentElement, 'Relationship')) {
    const id = rel.getAttribute('Id')
    const target = rel.getAttribute('Target')
    if (id && target) map.set(id, resolveZipRelTarget(partPath, target))
  }
  return map
}

function mimeForMedia(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() || ''
  if (ext === 'png') return 'image/png'
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg'
  if (ext === 'svg') return 'image/svg+xml'
  if (ext === 'gif') return 'image/gif'
  if (ext === 'webp') return 'image/webp'
  return 'application/octet-stream'
}

async function parsePptx(buf: Uint8Array): Promise<ParsedPresentation | null> {
  const entries = listZipEntries(buf)
  const presXml = await readZipText(buf, 'ppt/presentation.xml')
  const presDoc = parseXml(presXml)
  if (!presDoc) return null

  const sldSz = presDoc.getElementsByTagNameNS('*', 'sldSz')[0]
  const width = (Number(sldSz?.getAttribute('cx') || 12192000)) * EMU_TO_PX
  const height = (Number(sldSz?.getAttribute('cy') || 6858000)) * EMU_TO_PX

  const themeEntry = entries.find((e) => /^ppt\/theme\/theme\d+\.xml$/.test(e)) || 'ppt/theme/theme1.xml'
  const theme = parseThemeColors(parseXml(await readZipText(buf, themeEntry)))

  const mediaCache = new Map<string, string>()
  const objectUrls: string[] = []
  const getMediaUrl = async (zipPath: string): Promise<string | undefined> => {
    if (mediaCache.has(zipPath)) return mediaCache.get(zipPath)
    const bytes = await readZipBytes(buf, zipPath)
    if (!bytes) return undefined
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: mimeForMedia(zipPath) }))
    mediaCache.set(zipPath, url)
    objectUrls.push(url)
    return url
  }

  // Slide order from presentation.xml <p:sldIdLst>, fallback to numeric slide filenames
  const presRels = parseRels(parseXml(await readZipText(buf, relsPathFor('ppt/presentation.xml'))), 'ppt/presentation.xml')
  const sldIds = Array.from(presDoc.getElementsByTagNameNS('*', 'sldId'))
  let slidePaths = sldIds
    .map((el) => el.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') || el.getAttribute('r:id'))
    .map((rid) => (rid ? presRels.get(rid) : undefined))
    .filter((p): p is string => Boolean(p))

  if (slidePaths.length === 0) {
    slidePaths = entries
      .filter((e) => /^ppt\/slides\/slide\d+\.xml$/.test(e))
      .sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]))
  }

  const parseBgFrom = async (doc: Document | null, rels: Map<string, string>): Promise<{ color?: string; img?: string }> => {
    if (!doc) return {}
    const bg = doc.getElementsByTagNameNS('*', 'bg')[0]
    if (!bg) return {}
    const bgPr = firstChild(bg, 'bgPr')
    const bgRef = firstChild(bg, 'bgRef')
    if (bgPr) {
      const solid = firstChild(bgPr, 'solidFill')
      const color = parseColor(solid, theme)
      if (color) return { color }
      const blipFill = firstChild(bgPr, 'blipFill')
      const blip = firstChild(blipFill, 'blip')
      const rid = blip?.getAttribute('r:embed') || blip?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed')
      if (rid && rels.get(rid)) {
        const img = await getMediaUrl(rels.get(rid)!)
        if (img) return { img }
      }
    }
    if (bgRef) {
      const color = parseColor(bgRef, theme)
      if (color) return { color }
    }
    return {}
  }

  const extractSpTreeItems = async (
    spTree: Element | undefined,
    rels: Map<string, string>,
    isMasterOrLayout: boolean,
    placeholderBoxes?: Map<string, Box>
  ): Promise<SlideItem[]> => {
    if (!spTree) return []
    const items: SlideItem[] = []
    for (const node of childElements(spTree)) {
      if (node.localName === 'pic') {
        const spPr = firstChild(node, 'spPr')
        const box = parseXfrm(spPr)
        const blipFill = firstChild(node, 'blipFill')
        const blip = firstChild(blipFill, 'blip')
        const rid = blip?.getAttribute('r:embed') || blip?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed')
        const target = rid ? rels.get(rid) : undefined
        if (box && target) {
          const src = await getMediaUrl(target)
          if (src) items.push({ kind: 'pic', box, src })
        }
      } else if (node.localName === 'sp') {
        const nvSpPr = firstChild(node, 'nvSpPr')
        const nvPr = firstChild(nvSpPr, 'nvPr')
        const ph = firstChild(nvPr, 'ph')
        // Skip empty placeholder boxes on master/layout slides
        if (isMasterOrLayout && ph) continue

        const spPr = firstChild(node, 'spPr')
        let box = parseXfrm(spPr)
        if (!box && ph && placeholderBoxes) {
          const phKey = `${ph.getAttribute('type') || 'body'}:${ph.getAttribute('idx') || ''}`
          box = placeholderBoxes.get(phKey) || placeholderBoxes.get(`${ph.getAttribute('type') || 'body'}:`) || null
        }
        if (!box) continue

        const solidFill = firstChild(spPr, 'solidFill')
        const fill = parseColor(solidFill, theme)
        const ln = firstChild(spPr, 'ln')
        const borderColor = ln && !firstChild(ln, 'noFill') ? parseColor(firstChild(ln, 'solidFill'), theme) : undefined
        const borderWidthPx = ln?.getAttribute('w') ? Math.max(1, Number(ln.getAttribute('w')) * EMU_TO_PX) : undefined

        const txBody = firstChild(node, 'txBody')
        const bodyPr = firstChild(txBody, 'bodyPr')
        const anchor = bodyPr?.getAttribute('anchor')
        const vAlign: SlideShape['vAlign'] = anchor === 'ctr' ? 'middle' : anchor === 'b' ? 'bottom' : 'top'
        const paragraphs = parseParagraphs(txBody, theme, theme.tx1)
        const hasText = paragraphs.some((p) => p.runs.some((r) => r.text.trim().length > 0))
        if (!fill && !borderColor && !hasText) continue
        items.push({ kind: 'shape', box, fill, borderColor, borderWidthPx, vAlign, paragraphs })
      } else if (node.localName === 'graphicFrame') {
        const xfrm = firstChild(node, 'xfrm')
        const box = parseXfrm(xfrm)
        const tbl = node.getElementsByTagNameNS('*', 'tbl')[0]
        if (!box || !tbl) continue
        const tblPr = firstChild(tbl, 'tblPr')
        const firstRowStyled = tblPr?.getAttribute('firstRow') === '1'
        const tblGrid = firstChild(tbl, 'tblGrid')
        const colWidths = childElements(tblGrid, 'gridCol').map((c) => Number(c.getAttribute('w') || 0) * EMU_TO_PX)

        const rows: SlideTable['rows'] = []
        const trList = childElements(tbl, 'tr')
        for (let rIdx = 0; rIdx < trList.length; rIdx++) {
          const tr = trList[rIdx]
          const rowH = Number(tr.getAttribute('h') || 0) * EMU_TO_PX
          const cells: TableCell[] = []
          for (const tc of childElements(tr, 'tc')) {
            if (tc.getAttribute('hMerge') === '1' || tc.getAttribute('vMerge') === '1') continue
            const tcPr = firstChild(tc, 'tcPr')
            const explicitFill = parseColor(firstChild(tcPr, 'solidFill'), theme)
            const fill = explicitFill || (firstRowStyled && rIdx === 0 ? '#eceae4' : '#ffffff')
            const anchor = tcPr?.getAttribute('anchor')
            const vAlign: TableCell['vAlign'] = anchor === 'ctr' ? 'middle' : anchor === 'b' ? 'bottom' : 'top'

            const borderColor = (lnName: string) => {
              const ln = firstChild(tcPr, lnName)
              if (!ln) return '1px solid #e2dfd7'
              if (firstChild(ln, 'noFill')) return 'none'
              const c = parseColor(firstChild(ln, 'solidFill'), theme)
              return c ? `1px solid ${c}` : '1px solid #e2dfd7'
            }

            const txBody = firstChild(tc, 'txBody')
            const paragraphs = parseParagraphs(txBody, theme, theme.tx1, 11)
            const gridSpan = Number(tc.getAttribute('gridSpan') || 1)
            const rowSpan = Number(tc.getAttribute('rowSpan') || 1)
            cells.push({
              fill,
              borderTop: borderColor('lnT'),
              borderBottom: borderColor('lnB'),
              borderLeft: borderColor('lnL'),
              borderRight: borderColor('lnR'),
              vAlign,
              paragraphs,
              colSpan: gridSpan > 1 ? gridSpan : undefined,
              rowSpan: rowSpan > 1 ? rowSpan : undefined,
            })
          }
          rows.push({ height: rowH, cells })
        }
        items.push({ kind: 'table', box, colWidths, rows })
      }
    }
    return items
  }

  const slides: ParsedSlide[] = []
  for (const slidePath of slidePaths.slice(0, 60)) {
    const slideDoc = parseXml(await readZipText(buf, slidePath))
    if (!slideDoc) continue
    const slideRels = parseRels(parseXml(await readZipText(buf, relsPathFor(slidePath))), slidePath)

    // Find layout and master for inherited backgrounds & logos
    let layoutPath: string | undefined
    for (const [, target] of slideRels) {
      if (target.includes('slideLayout')) {
        layoutPath = target
        break
      }
    }
    const layoutDoc = layoutPath ? parseXml(await readZipText(buf, layoutPath)) : null
    const layoutRels = layoutPath ? parseRels(parseXml(await readZipText(buf, relsPathFor(layoutPath))), layoutPath) : new Map<string, string>()

    let masterPath: string | undefined
    for (const [, target] of layoutRels) {
      if (target.includes('slideMaster')) {
        masterPath = target
        break
      }
    }
    const masterDoc = masterPath ? parseXml(await readZipText(buf, masterPath)) : null
    const masterRels = masterPath ? parseRels(parseXml(await readZipText(buf, relsPathFor(masterPath))), masterPath) : new Map<string, string>()

    const slideBg = await parseBgFrom(slideDoc, slideRels)
    const layoutBg = !slideBg.color && !slideBg.img ? await parseBgFrom(layoutDoc, layoutRels) : {}
    const masterBg = !slideBg.color && !slideBg.img && !layoutBg.color && !layoutBg.img ? await parseBgFrom(masterDoc, masterRels) : {}

    const background = slideBg.color || layoutBg.color || masterBg.color || '#ffffff'
    const bgImage = slideBg.img || layoutBg.img || masterBg.img

    // Collect placeholder boxes from layout & master so title/body placeholders without explicit xfrm position properly
    const placeholderBoxes = new Map<string, Box>()
    for (const doc of [masterDoc, layoutDoc]) {
      const tree = doc?.getElementsByTagNameNS('*', 'spTree')[0]
      for (const sp of childElements(tree, 'sp')) {
        const ph = firstChild(firstChild(firstChild(sp, 'nvSpPr'), 'nvPr'), 'ph')
        const box = parseXfrm(firstChild(sp, 'spPr'))
        if (ph && box) {
          placeholderBoxes.set(`${ph.getAttribute('type') || 'body'}:${ph.getAttribute('idx') || ''}`, box)
          placeholderBoxes.set(`${ph.getAttribute('type') || 'body'}:`, box)
        }
      }
    }

    const masterItems = await extractSpTreeItems(masterDoc?.getElementsByTagNameNS('*', 'spTree')[0], masterRels, true)
    const layoutItems = await extractSpTreeItems(layoutDoc?.getElementsByTagNameNS('*', 'spTree')[0], layoutRels, true)
    const slideItems = await extractSpTreeItems(slideDoc.getElementsByTagNameNS('*', 'spTree')[0], slideRels, false, placeholderBoxes)

    slides.push({
      background,
      bgImage,
      items: [...masterItems, ...layoutItems, ...slideItems],
    })
  }

  return { width, height, slides, objectUrls }
}

function SlideStage({
  slide,
  width,
  height,
  fit = 'fill',
}: {
  slide: ParsedSlide
  width: number
  height: number
  fit?: 'fill' | 'contain'
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState<{ x: number; y: number }>({ x: 0.4, y: 0.4 })

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const update = () => {
      const cw = el.clientWidth
      const ch = el.clientHeight
      if (cw > 0 && ch > 0) {
        if (fit === 'contain') {
          const s = Math.min(cw / width, ch / height)
          setScale({ x: s, y: s })
        } else {
          setScale({ x: cw / width, y: ch / height })
        }
      }
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [width, height, fit])

  return (
    <div
      ref={wrapRef}
      className={`w-full h-full flex items-center justify-center overflow-hidden ${
        fit === 'contain' ? 'bg-[#f4f5f7]' : ''
      }`}
    >
      <div
        style={{
          width: width * scale.x,
          height: height * scale.y,
        }}
        className="relative shrink-0 overflow-hidden"
      >
        <div
          style={{
            width,
            height,
            transform: `scale(${scale.x}, ${scale.y})`,
            transformOrigin: 'top left',
            backgroundColor: slide.background,
            backgroundImage: slide.bgImage ? `url(${slide.bgImage})` : undefined,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
          className="relative select-text font-sans"
        >
          {slide.items.map((item, idx) => {
            if (item.kind === 'pic') {
              return (
                <img
                  key={idx}
                  src={item.src}
                  alt=""
                  style={{
                    position: 'absolute',
                    left: item.box.x,
                    top: item.box.y,
                    width: item.box.w,
                    height: item.box.h,
                  }}
                  className="object-contain pointer-events-none select-none"
                />
              )
            }
            if (item.kind === 'shape') {
              return (
                <div
                  key={idx}
                  style={{
                    position: 'absolute',
                    left: item.box.x,
                    top: item.box.y,
                    width: item.box.w,
                    height: item.box.h,
                    backgroundColor: item.fill,
                    border: item.borderColor ? `${item.borderWidthPx ?? 1}px solid ${item.borderColor}` : undefined,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent:
                      item.vAlign === 'middle' ? 'center' : item.vAlign === 'bottom' ? 'flex-end' : 'flex-start',
                    padding: '4px 8px',
                    overflow: 'hidden',
                  }}
                >
                  {item.paragraphs.map((p, pIdx) => (
                    <p
                      key={pIdx}
                      style={{ textAlign: p.align, margin: '2px 0', lineHeight: 1.3 }}
                    >
                      {p.bullet && <span style={{ marginRight: 6 }}>{p.bullet}</span>}
                      {p.runs.map((r, rIdx) => (
                        <span
                          key={rIdx}
                          style={{
                            fontSize: r.fontSizePt ? `${r.fontSizePt}pt` : undefined,
                            fontWeight: r.bold ? 700 : 400,
                            fontStyle: r.italic ? 'italic' : undefined,
                            textDecoration: r.underline ? 'underline' : undefined,
                            color: r.color,
                            fontFamily: r.fontFamily,
                            whiteSpace: 'pre-wrap',
                          }}
                        >
                          {r.text}
                        </span>
                      ))}
                    </p>
                  ))}
                </div>
              )
            }
            const totalColW = item.colWidths.reduce((sum, w) => sum + w, 0)
            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: item.box.x,
                  top: item.box.y,
                  width: item.box.w,
                  minHeight: item.box.h,
                }}
              >
                <table className="w-full border-collapse table-fixed">
                  {item.colWidths.length > 0 && totalColW > 0 && (
                    <colgroup>
                      {item.colWidths.map((cw, cIdx) => (
                        <col key={cIdx} style={{ width: `${(cw / totalColW) * 100}%` }} />
                      ))}
                    </colgroup>
                  )}
                  <tbody>
                    {item.rows.map((row, rIdx) => (
                      <tr key={rIdx} style={{ minHeight: row.height || undefined }}>
                        {row.cells.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            colSpan={cell.colSpan}
                            rowSpan={cell.rowSpan}
                            style={{
                              backgroundColor: cell.fill,
                              borderTop: cell.borderTop,
                              borderBottom: cell.borderBottom,
                              borderLeft: cell.borderLeft,
                              borderRight: cell.borderRight,
                              verticalAlign: cell.vAlign,
                              padding: '6px 10px',
                            }}
                          >
                            {cell.paragraphs.map((p, pIdx) => (
                              <p key={pIdx} style={{ textAlign: p.align, margin: '1px 0', lineHeight: 1.3 }}>
                                {p.runs.map((r, runIdx) => (
                                  <span
                                    key={runIdx}
                                    style={{
                                      fontSize: r.fontSizePt ? `${r.fontSizePt}pt` : undefined,
                                      fontWeight: r.bold ? 700 : 400,
                                      fontStyle: r.italic ? 'italic' : undefined,
                                      color: r.color,
                                      fontFamily: r.fontFamily,
                                      whiteSpace: 'pre-wrap',
                                    }}
                                  >
                                    {r.text}
                                  </span>
                                ))}
                              </p>
                            ))}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function PptxSlideViewer({
  assetId,
  src,
  fallback,
  fit = 'fill',
}: {
  assetId?: string
  src: string | null
  fallback?: React.ReactNode
  fit?: 'fill' | 'contain'
}) {
  const [pres, setPres] = useState<ParsedPresentation | null>(null)
  const [loading, setLoading] = useState(true)
  const [slideIdx, setSlideIdx] = useState(0)

  useEffect(() => {
    let cancelled = false
    let urlsToRevoke: string[] = []
    setLoading(true)

    const load = async () => {
      try {
        let buf: Uint8Array | null = null
        if (assetId) {
          const blob = await getImageBlob(assetId).catch(() => null)
          if (blob) buf = new Uint8Array(await blob.arrayBuffer())
        }
        if (!buf && src) {
          const res = await fetch(src).catch(() => null)
          if (res && res.ok) buf = new Uint8Array(await res.arrayBuffer())
        }
        if (!buf || cancelled) {
          if (!cancelled) setLoading(false)
          return
        }
        const parsed = await parsePptx(buf)
        if (cancelled) {
          parsed?.objectUrls.forEach((u) => URL.revokeObjectURL(u))
          return
        }
        if (parsed) {
          urlsToRevoke = parsed.objectUrls
          setPres(parsed)
        }
      } catch {
        // fallback to text preview
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
      urlsToRevoke.forEach((u) => URL.revokeObjectURL(u))
    }
  }, [assetId, src])

  const total = pres?.slides.length ?? 0
  const safeIdx = useMemo(() => Math.min(slideIdx, Math.max(0, total - 1)), [slideIdx, total])

  if (pres && total > 0) {
    return (
      <div className="relative w-full h-full group/pptx bg-white overflow-hidden">
        <SlideStage slide={pres.slides[safeIdx]} width={pres.width} height={pres.height} fit={fit} />
        {total > 1 && (
          <>
            <div
              {...NO_DRAG}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
              className="absolute bottom-2.5 left-2.5 z-20 rounded-md bg-white/95 backdrop-blur-xs border border-gray-200/90 text-gray-600 px-2 py-0.5 text-[11px] font-medium shadow-xs tabular-nums select-none"
            >
              {safeIdx + 1} / {total}
            </div>
            <div
              {...NO_DRAG}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
              className="absolute bottom-2.5 right-2.5 z-20 flex items-center gap-1.5"
            >
              <button
                type="button"
                {...NO_DRAG}
                onClick={(e) => {
                  e.stopPropagation()
                  setSlideIdx((i) => Math.max(0, i - 1))
                }}
                disabled={safeIdx <= 0}
                aria-label="Previous slide"
                className="w-6 h-6 rounded-full bg-white/95 backdrop-blur-xs border border-gray-200/90 text-gray-600 hover:bg-gray-50 hover:text-gray-900 shadow-xs flex items-center justify-center disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                {...NO_DRAG}
                onClick={(e) => {
                  e.stopPropagation()
                  setSlideIdx((i) => Math.min(total - 1, i + 1))
                }}
                disabled={safeIdx >= total - 1}
                aria-label="Next slide"
                className="w-6 h-6 rounded-full bg-white/95 backdrop-blur-xs border border-gray-200/90 text-gray-600 hover:bg-gray-50 hover:text-gray-900 shadow-xs flex items-center justify-center disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        )}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="w-full h-full bg-white flex items-center justify-center">
        <span className="text-[11px] text-gray-400">Loading slides…</span>
      </div>
    )
  }

  return <>{fallback ?? null}</>
}
