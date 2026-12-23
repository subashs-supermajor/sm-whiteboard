import { NextRequest } from 'next/server'
import { GET as metadataGet } from '@/app/api/metadata/route'

/**
 * /api/og-preview?url=...
 * Open Graph metadata preview endpoint (alias for /api/metadata)
 */
export async function GET(request: NextRequest) {
  return metadataGet(request)
}
