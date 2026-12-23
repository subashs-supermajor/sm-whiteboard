import { NextRequest, NextResponse } from 'next/server'

// Private IP / SSRF filter
function isPrivateOrLocalHost(hostname: string): boolean {
  const lower = hostname.toLowerCase()
  if (
    lower === 'localhost' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower === '127.0.0.1' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower === '169.254.169.254'
  ) {
    return true
  }

  // IPv4 regex checks for private subnets: 10.x.x.x, 192.168.x.x, 172.16.x.x-172.31.x.x
  const parts = lower.split('.').map((p) => parseInt(p, 10))
  if (parts.length === 4 && parts.every((p) => !isNaN(p) && p >= 0 && p <= 255)) {
    if (parts[0] === 10) return true
    if (parts[0] === 127) return true
    if (parts[0] === 192 && parts[1] === 168) return true
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true
    if (parts[0] === 169 && parts[1] === 254) return true
  }

  return false
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const targetUrl = searchParams.get('url')

  if (!targetUrl) {
    return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 })
  }

  // Normalize URL
  let parsedUrl: URL
  try {
    const withScheme = /^https?:\/\//i.test(targetUrl) ? targetUrl : `https://${targetUrl}`
    parsedUrl = new URL(withScheme)
  } catch {
    return NextResponse.json({ error: 'Invalid URL format' }, { status: 400 })
  }

  if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
    return NextResponse.json({ error: 'Only HTTP and HTTPS protocols are supported' }, { status: 400 })
  }

  if (isPrivateOrLocalHost(parsedUrl.hostname)) {
    return NextResponse.json({ error: 'Restricted host' }, { status: 403 })
  }

  const domain = parsedUrl.hostname.replace(/^www\./i, '')
  const fallbackFavicon = `https://${parsedUrl.hostname}/favicon.ico`

  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 3500)

    const response = await fetch(parsedUrl.toString(), {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    })
    clearTimeout(timeout)

    if (!response.ok) {
      return NextResponse.json({
        success: false,
        domain,
        title: domain,
        description: `Preview unavailable for ${domain}`,
        faviconUrl: fallbackFavicon,
      })
    }

    const html = await response.text()

    // Helper regex extractors
    const getMetaContent = (property: string): string | null => {
      const match =
        html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${property}["'][^>]+content=["']([^"']*)["']`, 'i')) ||
        html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${property}["']`, 'i'))
      return match ? match[1].trim() : null
    }

    // Extract Title
    let title =
      getMetaContent('og:title') ||
      getMetaContent('twitter:title') ||
      (() => {
        const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i)
        return titleMatch ? titleMatch[1].trim() : null
      })() ||
      domain

    // Extract Description
    let description =
      getMetaContent('og:description') ||
      getMetaContent('twitter:description') ||
      getMetaContent('description') ||
      `Links to ${domain}`

    // Extract Image
    let imageUrl: string | null = getMetaContent('og:image') || getMetaContent('twitter:image')
    if (imageUrl && !imageUrl.startsWith('http')) {
      try {
        imageUrl = new URL(imageUrl, parsedUrl.origin).toString()
      } catch {
        imageUrl = null
      }
    }

    // Extract Favicon
    let faviconUrl = (() => {
      const iconMatch = html.match(/<link[^>]+rel=["'](?:shortcut )?icon["'][^>]+href=["']([^"']*)["']/i)
      if (iconMatch && iconMatch[1]) {
        const href = iconMatch[1].trim()
        if (href.startsWith('http')) return href
        try {
          return new URL(href, parsedUrl.origin).toString()
        } catch {
          return fallbackFavicon
        }
      }
      return fallbackFavicon
    })()

    return NextResponse.json({
      success: true,
      url: parsedUrl.toString(),
      domain,
      title,
      description,
      imageUrl: imageUrl || null,
      faviconUrl,
    })
  } catch (err: any) {
    return NextResponse.json({
      success: false,
      domain,
      title: domain,
      description: `Preview unavailable for ${domain}`,
      faviconUrl: fallbackFavicon,
      error: err?.message || 'Failed to fetch metadata',
    })
  }
}
