import { useCallback, useState } from 'react'

export default function ImageUploader({ onImageLoad }) {
  const [dragging, setDragging] = useState(false)

  const processFile = useCallback((file) => {
    if (!file || !file.type.startsWith('image/')) return
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      // Limit large images to max 1200px on longest side for performance
      const MAX = 1200
      let { width, height } = img
      if (width > MAX || height > MAX) {
        const ratio = Math.min(MAX / width, MAX / height)
        width = Math.round(width * ratio)
        height = Math.round(height * ratio)
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, width, height)
      const imageData = ctx.getImageData(0, 0, width, height)
      URL.revokeObjectURL(url)
      onImageLoad(imageData, file.name)
    }
    img.src = url
  }, [onImageLoad])

  const handleFileInput = useCallback((e) => {
    processFile(e.target.files?.[0])
  }, [processFile])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    processFile(e.dataTransfer.files?.[0])
  }, [processFile])

  const handleDragOver = useCallback((e) => {
    e.preventDefault()
    setDragging(true)
  }, [])

  const handleDragLeave = useCallback(() => setDragging(false), [])

  return (
    <label
      className={`
        flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed
        cursor-pointer transition-colors select-none
        ${dragging
          ? 'border-pink-400 bg-pink-50'
          : 'border-stone-300 bg-white hover:border-pink-300 hover:bg-pink-50/30'
        }
      `}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <svg className="w-10 h-10 text-stone-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
      </svg>
      <span className="text-sm font-medium text-stone-600">Drop an image or click to browse</span>
      <span className="text-xs text-stone-400">PNG, JPG, GIF, WebP</span>
      <input type="file" accept="image/*" className="hidden" onChange={handleFileInput} />
    </label>
  )
}
