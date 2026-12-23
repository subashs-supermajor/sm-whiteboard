'use client'

import { use } from 'react'
import { notFound } from 'next/navigation'
import { SharedBoardView } from '@/components/sharing/SharedBoardView'

export default function SharedBoardPage({ params }: { params: Promise<{ kind: string; token: string }> }) {
  const { kind, token } = use(params)
  if ((kind !== 'v' && kind !== 'e') || !/^[0-9a-f]{64}$/.test(token)) notFound()
  return <SharedBoardView kind={kind} token={token} />
}
