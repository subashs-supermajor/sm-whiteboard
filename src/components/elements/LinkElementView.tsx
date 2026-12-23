'use client'

import React, { useState } from 'react'
import { LinkElement } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import { ExternalLink, Globe, Edit2, Check, Loader2, AlertCircle } from 'lucide-react'

interface LinkElementViewProps {
  element: LinkElement
}

export function LinkElementView({ element }: LinkElementViewProps) {
  const updateElement = useCanvasStore((s) => s.updateElement)
  const { content } = element

  const [isEditingUrl, setIsEditingUrl] = useState(!content.url)
  const [urlInput, setUrlInput] = useState(content.url || '')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Direct editing of title and description
  const [isEditingMeta, setIsEditingMeta] = useState(false)
  const [titleInput, setTitleInput] = useState(content.title || '')
  const [descInput, setDescInput] = useState(content.description || '')

  let domain = content.domain || ''
  if (!domain && content.url) {
    try {
      domain = new URL(content.url).hostname.replace(/^www\./i, '')
    } catch {
      domain = content.url
    }
  }

  // Normalize and fetch metadata
  const handleFetchMetadata = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!urlInput.trim()) return

    let normalizedUrl = urlInput.trim()
    if (!/^https?:\/\//i.test(normalizedUrl)) {
      normalizedUrl = `https://${normalizedUrl}`
      setUrlInput(normalizedUrl)
    }

    setIsLoading(true)
    setErrorMessage(null)

    try {
      const res = await fetch(`/api/metadata?url=${encodeURIComponent(normalizedUrl)}`)
      const data = await res.json()

      if (data.error && !data.title) {
        setErrorMessage(data.error)
        // Fallback title
        const host = new URL(normalizedUrl).hostname.replace(/^www\./i, '')
        updateElement(element.id, {
          content: {
            ...content,
            url: normalizedUrl,
            title: host,
            domain: host,
            description: `Link to ${host}`,
            status: 'error',
          },
        })
      } else {
        updateElement(element.id, {
          content: {
            ...content,
            url: data.url || normalizedUrl,
            title: data.title || domain || 'Untitled Link',
            description: data.description || '',
            imageUrl: data.imageUrl || undefined,
            faviconUrl: data.faviconUrl || undefined,
            domain: data.domain || domain,
            status: 'success',
          },
        })
      }
      setIsEditingUrl(false)
    } catch {
      // Safe fallback when network or API fails
      try {
        const host = new URL(normalizedUrl).hostname.replace(/^www\./i, '')
        updateElement(element.id, {
          content: {
            ...content,
            url: normalizedUrl,
            title: host,
            domain: host,
            description: `Link to ${host}`,
            status: 'error',
          },
        })
      } catch {
        setErrorMessage('Invalid URL format')
      }
      setIsEditingUrl(false)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSaveMeta = () => {
    setIsEditingMeta(false)
    updateElement(element.id, {
      content: {
        ...content,
        title: titleInput || content.title,
        description: descInput,
      },
    })
  }

  return (
    <div
      className="w-full h-full bg-white rounded-md border border-milanote-border flex flex-col overflow-hidden shadow-xs group select-none"
      onMouseDown={(e) => {
        // Prevent card drag when interacting inside inputs or buttons
        if (isEditingUrl || isEditingMeta) {
          e.stopPropagation()
        }
      }}
    >
      {/* URL Input / Edit Mode */}
      {isEditingUrl ? (
        <form onSubmit={handleFetchMetadata} className="p-3 flex flex-col justify-between h-full bg-gray-50/70">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-milanote-dark">
              <span>Enter Web Link</span>
              {content.url && (
                <button
                  type="button"
                  onClick={() => setIsEditingUrl(false)}
                  className="text-[10px] text-milanote-muted hover:text-milanote-dark"
                >
                  Cancel
                </button>
              )}
            </div>
            <input
              type="text"
              autoFocus
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="e.g. milanote.com or https://..."
              className="w-full text-xs px-2.5 py-1.5 border border-milanote-border rounded-md bg-white outline-none focus:border-milanote-blue text-milanote-dark"
            />
            {errorMessage && (
              <div className="flex items-center space-x-1 text-[11px] text-red-500">
                <AlertCircle className="w-3 h-3 shrink-0" />
                <span className="truncate">{errorMessage}</span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end space-x-2 pt-2">
            <button
              type="submit"
              disabled={isLoading || !urlInput.trim()}
              className="px-3 py-1 bg-milanote-blue text-white text-xs font-medium rounded-md hover:bg-blue-600 disabled:opacity-50 flex items-center space-x-1.5 transition-colors"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Fetching...</span>
                </>
              ) : (
                <>
                  <Check className="w-3 h-3" />
                  <span>Save Link</span>
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <>
          {/* Cover Image Preview */}
          {content.imageUrl ? (
            <div className="flex-1 min-h-[112px] w-full bg-gray-100 overflow-hidden relative">
              <img
                src={content.imageUrl}
                alt={content.title}
                className="w-full h-full object-cover transition-transform group-hover:scale-102 duration-200"
                onError={(e) => {
                  // Hide image cleanly if remote image fails to load
                  ;(e.target as HTMLElement).style.display = 'none'
                }}
              />
            </div>
          ) : null}

          {/* Card Content & Title Area */}
          <div className={`p-3 flex flex-col justify-between ${content.imageUrl ? 'shrink-0' : 'flex-1'}`}>
            {isEditingMeta ? (
              <div className="space-y-1.5" onMouseDown={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="Card title"
                  className="w-full text-xs font-semibold px-1 py-0.5 border border-milanote-border rounded bg-white outline-none focus:border-milanote-blue"
                />
                <textarea
                  value={descInput}
                  onChange={(e) => setDescInput(e.target.value)}
                  placeholder="Description..."
                  rows={2}
                  className="w-full text-[11px] px-1 py-0.5 border border-milanote-border rounded bg-white outline-none focus:border-milanote-blue resize-none"
                />
                <div className="flex justify-end">
                  <button
                    onClick={handleSaveMeta}
                    className="text-[10px] px-2 py-0.5 bg-milanote-blue text-white rounded font-medium"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-start justify-between">
                  <h4
                    onDoubleClick={(e) => {
                      e.stopPropagation()
                      setTitleInput(content.title)
                      setDescInput(content.description)
                      setIsEditingMeta(true)
                    }}
                    className="text-xs font-semibold text-milanote-dark line-clamp-2 leading-snug cursor-text"
                    title="Double-click to edit title"
                  >
                    {content.title || domain || 'Untitled Link'}
                  </h4>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setIsEditingUrl(true)
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-gray-100 text-milanote-muted hover:text-milanote-dark transition-opacity"
                    title="Edit URL"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                </div>

                {content.description && (
                  <p
                    onDoubleClick={(e) => {
                      e.stopPropagation()
                      setTitleInput(content.title)
                      setDescInput(content.description)
                      setIsEditingMeta(true)
                    }}
                    className="text-[11px] text-milanote-muted line-clamp-2 mt-1 leading-normal cursor-text"
                    title="Double-click to edit description"
                  >
                    {content.description}
                  </p>
                )}
              </div>
            )}

            {/* Footer with Favicon, Domain, and Single-Click External Open */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-[10px] text-milanote-muted mt-2">
              <div className="flex items-center space-x-1.5 truncate">
                {content.faviconUrl ? (
                  <img
                    src={content.faviconUrl}
                    alt=""
                    className="w-3.5 h-3.5 shrink-0 rounded-xs"
                    onError={(e) => {
                      ;(e.target as HTMLElement).style.display = 'none'
                    }}
                  />
                ) : (
                  <Globe className="w-3.5 h-3.5 text-milanote-muted shrink-0" />
                )}
                <span className="truncate font-medium">{domain}</span>
              </div>

              {content.url && (
                <a
                  href={content.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="text-milanote-muted hover:text-milanote-blue hover:bg-blue-50 p-1 rounded transition-colors"
                  title="Open link in new tab"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
