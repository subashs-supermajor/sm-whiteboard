'use client'

import { fixSampleImageUrl } from '@/lib/sampleMedia'
import React, { useState, useEffect, useRef } from 'react'
import { ImageElement } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import {
  saveImageBlob,
  getImageUrlForAsset,
  validateImageFile,
} from '@/lib/imageStorage'
import { uploadImageToCloudIfActive, resolveCloudImageUrl } from '@/lib/cloud/imageAssets'
import { Image as ImageIcon, Upload, AlertCircle, RefreshCw, Trash2, Download } from 'lucide-react'

interface ImageElementViewProps {
  element: ImageElement
}

export function ImageElementView({ element }: ImageElementViewProps) {
  const updateElement = useCanvasStore((s) => s.updateElement)
  const isSelected = useCanvasStore((s) => s.selectedElementIds.includes(element.id))
  const { content } = element

  const [activeUrl, setActiveUrl] = useState<string>(fixSampleImageUrl(content.imageUrl || ''))
  const [isEditingCaption, setIsEditingCaption] = useState(false)
  const [captionText, setCaptionText] = useState(content.caption || '')
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const captionInputRef = useRef<HTMLTextAreaElement>(null)

  // Stable composite key ensures hook dependency array size is permanently 1
  const assetId = content.assetId || ''
  const storagePath = content.storagePath || ''
  const rawImageUrl = fixSampleImageUrl(content.imageUrl || '')
  const imageKey = `${assetId}::${storagePath}::${rawImageUrl}`

  // Resolve the image: this device's IndexedDB copy first, then the cloud
  // copy (signed URL), then a plain remote URL.
  useEffect(() => {
    let isMounted = true
    const apply = (url: string | null | undefined) => {
      if (isMounted && url) setActiveUrl((prev) => (prev !== url ? url : prev))
    }

    const resolve = async () => {
      if (assetId) {
        const local = await getImageUrlForAsset(assetId).catch(() => null)
        if (local) return apply(local)
      }
      if (storagePath) {
        const signed = await resolveCloudImageUrl(storagePath)
        if (signed) return apply(signed)
      }
      if (rawImageUrl && !rawImageUrl.startsWith('blob:')) {
        apply(rawImageUrl)
      }
    }
    void resolve()

    return () => {
      isMounted = false
    }
  }, [imageKey])

  // Sync caption if updated externally
  useEffect(() => {
    setCaptionText((prev) => (prev !== (content.caption || '') ? (content.caption || '') : prev))
  }, [content.caption])

  // Listen for caption focus event (e.g. from context sidebar)
  useEffect(() => {
    const handleFocusCaption = (e: Event) => {
      const { elementId } = (e as CustomEvent).detail || {}
      if (elementId === element.id) {
        setIsEditingCaption(true)
        setTimeout(() => {
          captionInputRef.current?.focus()
          captionInputRef.current?.select()
        }, 50)
      }
    }
    window.addEventListener('focus-image-caption', handleFocusCaption)
    return () => window.removeEventListener('focus-image-caption', handleFocusCaption)
  }, [element.id])

  const processFile = async (file: File) => {
    const validation = validateImageFile(file)
    if (!validation.valid) {
      setUploadError(validation.error || 'Invalid image file')
      return
    }

    setUploadError(null)
    setIsUploading(true)

    try {
      const { assetId, objectUrl, width, height, aspectRatio } = await saveImageBlob(file)
      setActiveUrl(objectUrl)

      const cloud = await uploadImageToCloudIfActive(element.boardId, file, { width, height })
      if (!cloud.uploaded && cloud.error) {
        setUploadError(`Saved on this device only (cloud upload failed: ${cloud.error})`)
      }

      // Compute natural height based on aspect ratio
      const computedHeight = Math.round(element.width / (aspectRatio || 1)) + 40 // +40 for caption dock

      updateElement(element.id, {
        height: Math.max(120, computedHeight),
        content: {
          ...content,
          assetId,
          imageUrl: objectUrl,
          ...(cloud.uploaded ? { cloudAssetId: cloud.cloudAssetId, storagePath: cloud.storagePath } : {}),
          originalWidth: width,
          originalHeight: height,
          aspectRatio,
          caption: content.caption || '',
        },
      })
    } catch {
      setUploadError('Failed to save image to IndexedDB')
    } finally {
      setIsUploading(false)
    }
  }

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      processFile(file)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const file = e.dataTransfer.files?.[0]
    if (file && file.type.startsWith('image/')) {
      processFile(file)
    }
  }

  const handleSaveCaption = () => {
    setIsEditingCaption(false)
    updateElement(element.id, {
      content: { ...content, caption: captionText.trim() },
    })
  }

  const handleDeleteCaption = () => {
    setIsEditingCaption(false)
    setCaptionText('')
    updateElement(element.id, {
      content: { ...content, caption: '' },
    })
  }

  const handleDownloadImage = () => {
    if (!activeUrl) return
    const a = document.createElement('a')
    a.href = activeUrl
    a.download = (content.title || content.caption || 'image').trim().replace(/[^a-zA-Z0-9_\- ]/g, '') + '.png'
    a.target = '_blank'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  // Background removed: just the subject on the board, no card around it
  const cutout = !!content.backgroundRemoved
  const isTransparentBg = cutout || content.backgroundColor === 'transparent'
  const cardBg = cutout ? 'transparent' : content.backgroundColor || '#ffffff'

  return (
    <div
      style={{ backgroundColor: cardBg }}
      className={`w-full h-full rounded-md flex flex-col overflow-hidden group select-none relative ${
        isTransparentBg ? 'border border-transparent shadow-none' : 'border border-milanote-border shadow-xs'
      }`}
      onMouseDown={(e) => {
        // Prevent card dragging when interacting with file picker
        const target = e.target as HTMLElement
        if (target.tagName === 'INPUT' || target.tagName === 'BUTTON') {
          e.stopPropagation()
        }
      }}
      onDragOver={(e) => {
        e.preventDefault()
        e.stopPropagation()
      }}
      onDrop={handleDrop}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Main Image Area or Upload Placeholder */}
      <div className={`flex-1 min-h-0 min-w-0 relative overflow-hidden flex items-center justify-center ${cutout ? '' : 'bg-gray-50'}`}>
        {activeUrl ? (
          <>
            <img
              src={activeUrl}
              alt={content.caption || content.title || 'SM Whiteboard Card Image'}
              className="w-full h-full select-none pointer-events-none object-contain"
              loading="lazy"
            />
            {/* Quick Action Buttons on Hover: Download & Replace */}
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 flex items-center space-x-1 transition-opacity z-20">
              {/* <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handleDownloadImage()
                }}
                className="bg-white/90 hover:bg-white text-milanote-dark px-2 py-1 rounded shadow-xs text-[10px] font-medium flex items-center space-x-1 cursor-pointer transition-colors"
                title="Download image"
              >
                <Download className="w-3 h-3" />
                <span>Download</span>
              </button> */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  fileInputRef.current?.click()
                }}
                className="bg-white/90 hover:bg-white text-milanote-dark px-2 py-1 rounded shadow-xs text-[10px] font-medium flex items-center space-x-1 cursor-pointer transition-colors"
                title="Replace image"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Replace</span>
              </button>
            </div>
          </>
        ) : (
          <div
            onClick={(e) => {
              e.stopPropagation()
              fileInputRef.current?.click()
            }}
            className="flex flex-col items-center justify-center text-milanote-muted p-4 cursor-pointer hover:bg-gray-100/60 transition-colors w-full h-full"
          >
            <div className="w-10 h-10 rounded-full bg-white shadow-xs border border-milanote-border flex items-center justify-center mb-2">
              <Upload className="w-4 h-4 text-milanote-blue" />
            </div>
            <span className="text-xs font-semibold text-milanote-dark">Choose an image</span>
            <span className="text-[10px] text-milanote-muted mt-0.5">or drag and drop here</span>
            <span className="text-[9px] text-gray-400 mt-1">PNG, JPG, WEBP up to 15MB</span>
          </div>
        )}

        {/* Upload Error Banner */}
        {uploadError && (
          <div className="absolute bottom-2 left-2 right-2 bg-red-500/90 text-white text-[10px] py-1 px-2 rounded flex items-center space-x-1 shadow-xs">
            <AlertCircle className="w-3 h-3 shrink-0" />
            <span className="truncate">{uploadError}</span>
          </div>
        )}
      </div>

      {/* Caption bar attached directly below image (Image 2) */}
      {(content.showCaption || isEditingCaption) && !cutout && (
        <div
          className="bg-white border-t border-[#e2e5e9] px-3 py-2.5 relative flex items-center min-h-[40px] cursor-text shrink-0"
          onClick={(e) => {
            e.stopPropagation()
            setIsEditingCaption(true)
            window.dispatchEvent(new CustomEvent('caption-editing-start', { detail: { elementId: element.id } }))
          }}
        >
          {isEditingCaption ? (
            <textarea
              ref={captionInputRef}
              rows={1}
              autoFocus
              value={captionText}
              placeholder="Add a caption"
              onChange={(e) => {
                setCaptionText(e.target.value)
                updateElement(element.id, {
                  content: {
                    ...content,
                    caption: e.target.value,
                    showCaption: true,
                  },
                })
              }}
              onFocus={() => {
                window.dispatchEvent(new CustomEvent('caption-editing-start', { detail: { elementId: element.id } }))
              }}
              onBlur={() => {
                setIsEditingCaption(false)
                handleSaveCaption()
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  setIsEditingCaption(false)
                  handleSaveCaption()
                }
                if (e.key === 'Escape') {
                  setIsEditingCaption(false)
                }
              }}
              style={{
                fontWeight: content.captionBold ? 'bold' : 'normal',
                fontStyle: content.captionItalic ? 'italic' : 'normal',
                textDecoration: [
                  content.captionStrike ? 'line-through' : '',
                  content.captionUnderline ? 'underline' : '',
                ]
                  .filter(Boolean)
                  .join(' ') || 'none',
                textAlign: content.captionAlign || 'left',
                color: content.captionTextColor || '#1e293b',
                fontSize:
                  content.captionSize === 'small'
                    ? '11px'
                    : content.captionSize === 'large'
                    ? '15px'
                    : '13px',
              }}
              className="w-full bg-transparent outline-none border-none resize-none p-0 leading-snug font-sans placeholder:text-[#9ca3af] placeholder:font-normal placeholder:not-italic"
            />
          ) : (
            <div
              style={{
                fontWeight: content.captionBold ? 'bold' : 'normal',
                fontStyle: content.captionItalic ? 'italic' : 'normal',
                textDecoration: [
                  content.captionStrike ? 'line-through' : '',
                  content.captionUnderline ? 'underline' : '',
                ]
                  .filter(Boolean)
                  .join(' ') || 'none',
                textAlign: content.captionAlign || 'left',
                color: content.captionTextColor || '#1e293b',
                fontSize:
                  content.captionSize === 'small'
                    ? '11px'
                    : content.captionSize === 'large'
                    ? '15px'
                    : '13px',
              }}
              className="w-full text-[13px] leading-snug truncate"
            >
              {captionText || content.caption ? (
                content.captionLink ? (
                  <a
                    href={
                      (content.captionLink.startsWith('http://') || content.captionLink.startsWith('https://'))
                        ? content.captionLink
                        : `https://${content.captionLink}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="hover:underline text-blue-600"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {captionText || content.caption}
                  </a>
                ) : (
                  <span>{captionText || content.caption}</span>
                )
              ) : (
                <span className="text-[#9ca3af] font-normal not-italic">Add a caption</span>
              )}
            </div>
          )}

          {/* Resize grip lines at bottom-right corner (matching Image 2) */}
          <div className="absolute bottom-1 right-1 pointer-events-none opacity-40">
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M9 1L1 9M9 5L5 9M9 9L9 9" stroke="#64748b" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      )}
    </div>
  )
}
