import { useState, useEffect, useCallback, useRef } from 'react'
import ImageUploader from './components/ImageUploader.jsx'
import Controls, { LAYER_COLORS } from './components/Controls.jsx'
import SvgPreview from './components/SvgPreview.jsx'
import { process_image } from './wasm/svg_halftone_wasm.js'

const DEFAULT_SETTINGS = {
  spacing: 8,
  darkThreshold: 85,
  midThreshold: 170,
  backgroundColor: '#f0ece4',
  darkAngle: 45,
  midAngle: 75,
  lightAngle: 15,
}

export default function App() {
  const [imageData, setImageData] = useState(null)
  const [fileName, setFileName] = useState(null)
  const [svgString, setSvgString] = useState('')
  const [processing, setProcessing] = useState(false)
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const debounceTimer = useRef(null)

  // Re-generate SVG whenever image data or settings change (debounced)
  useEffect(() => {
    if (!imageData) return

    clearTimeout(debounceTimer.current)
    debounceTimer.current = setTimeout(() => {
      setProcessing(true)
      // Yield to the renderer so the spinner shows before the heavy computation
      requestAnimationFrame(() => {
        try {
          const pixels = new Uint8Array(imageData.data.buffer)
          const result = process_image(
            pixels,
            imageData.width,
            imageData.height,
            settings.spacing,
            settings.darkThreshold,
            settings.midThreshold,
            LAYER_COLORS.dark,
            LAYER_COLORS.mid,
            LAYER_COLORS.light,
            settings.backgroundColor,
            settings.darkAngle,
            settings.midAngle,
            settings.lightAngle,
          )
          if (result) setSvgString(result)
        } catch (err) {
          console.error('Halftone processing error:', err)
        } finally {
          setProcessing(false)
        }
      })
    }, 150)

    return () => clearTimeout(debounceTimer.current)
  }, [imageData, settings])

  const handleImageLoad = useCallback((imgData, name) => {
    setImageData(imgData)
    setFileName(name)
    setSvgString('')
  }, [])

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col">
      {/* Header */}
      <header className="bg-stone-900 text-white px-6 py-4 flex items-center gap-3">
        <div className="w-7 h-7 rounded-full bg-pink-500 flex items-center justify-center flex-shrink-0">
          <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
            <circle cx="5" cy="5" r="2.5"/>
            <circle cx="15" cy="5" r="2"/>
            <circle cx="10" cy="10" r="3"/>
            <circle cx="5" cy="15" r="1.5"/>
            <circle cx="15" cy="15" r="2.5"/>
          </svg>
        </div>
        <div>
          <h1 className="text-base font-semibold leading-tight">Raster to Halftone</h1>
          <p className="text-xs text-stone-400">Three-layer halftone SVG converter</p>
        </div>
      </header>

      {/* Body */}
      <main className="flex-1 flex gap-0 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-72 flex-shrink-0 bg-white border-r border-stone-200 overflow-y-auto">
          <div className="p-4 flex flex-col gap-5">
            <ImageUploader onImageLoad={handleImageLoad} />

            {imageData && (
              <>
                <div className="text-xs text-stone-400 text-center -mt-2">
                  {imageData.width} × {imageData.height} px
                </div>
                <Controls settings={settings} onChange={setSettings} />
              </>
            )}

            {!imageData && (
              <div className="text-center text-xs text-stone-400 py-4">
                Upload an image to get started
              </div>
            )}
          </div>
        </aside>

        {/* Preview area */}
        <section className="flex-1 p-6 overflow-auto flex flex-col">
          {processing && (
            <div className="flex items-center gap-2 text-sm text-stone-500 mb-4">
              <svg className="w-4 h-4 animate-spin text-pink-500" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
              </svg>
              Generating halftone…
            </div>
          )}

          {svgString ? (
            <SvgPreview svgString={svgString} fileName={fileName} />
          ) : (
            !processing && (
              <div className="flex-1 flex flex-col items-center justify-center text-stone-300 select-none">
                <svg className="w-24 h-24 mb-4" fill="none" stroke="currentColor" viewBox="0 0 100 100">
                  <circle cx="25" cy="25" r="10" strokeWidth="2"/>
                  <circle cx="75" cy="25" r="7"  strokeWidth="2"/>
                  <circle cx="50" cy="50" r="13" strokeWidth="2"/>
                  <circle cx="25" cy="75" r="5"  strokeWidth="2"/>
                  <circle cx="75" cy="75" r="10" strokeWidth="2"/>
                </svg>
                <p className="text-sm">Upload an image to see the halftone preview</p>
              </div>
            )
          )}
        </section>
      </main>
    </div>
  )
}
