import { useCallback } from 'react'

export default function SvgPreview({ svgString, fileName }) {
  const handleDownload = useCallback(() => {
    const blob = new Blob([svgString], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = (fileName?.replace(/\.[^.]+$/, '') ?? 'halftone') + '.svg'
    a.click()
    URL.revokeObjectURL(url)
  }, [svgString, fileName])

  if (!svgString) return null

  return (
    <div className="flex flex-col gap-3 h-full">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-stone-700">Preview</h2>
        <button
          onClick={handleDownload}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-medium
                     hover:bg-stone-700 active:bg-stone-800 transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Download SVG
        </button>
      </div>

      <div
        className="flex-1 rounded-xl border border-stone-200 overflow-hidden bg-stone-50
                   flex items-center justify-center min-h-[300px]"
        style={{ maxHeight: 'calc(100vh - 180px)' }}
      >
        <div
          className="w-full h-full flex items-center justify-center p-4"
          dangerouslySetInnerHTML={{ __html: svgString.replace(
            /width="[^"]*"\s*height="[^"]*"/,
            'width="100%" height="100%" style="max-width:100%;max-height:100%;object-fit:contain"'
          )}}
        />
      </div>
    </div>
  )
}
