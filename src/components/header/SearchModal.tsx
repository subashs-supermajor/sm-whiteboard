'use client'

import React from 'react'
import { GlobalSearchModal } from '@/components/search/GlobalSearchModal'

interface SearchModalProps {
  isOpen: boolean
  onClose: () => void
  onSelectBoard?: (boardName: string) => void
}

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  return <GlobalSearchModal isOpen={isOpen} onClose={onClose} />
}
