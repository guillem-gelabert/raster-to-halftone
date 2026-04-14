const LAYER_COLORS = {
  dark: '#000000',
  mid: '#FF69B4',
  light: '#FFFFFF',
}

function Slider({ label, value, min, max, step = 1, onChange, unit = '' }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between items-baseline">
        <span className="text-xs font-medium text-stone-600">{label}</span>
        <span className="text-xs font-mono text-stone-500">{value}{unit}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-pink-500"
      />
    </div>
  )
}

function ColorDot({ color, label }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className="w-4 h-4 rounded-full border border-stone-300 flex-shrink-0"
        style={{ backgroundColor: color }}
      />
      <span className="text-xs text-stone-600">{label}</span>
      <span className="text-xs font-mono text-stone-400 ml-auto">{color}</span>
    </div>
  )
}

export default function Controls({ settings, onChange }) {
  const set = (key) => (val) => onChange((prev) => ({ ...prev, [key]: val }))

  // Enforce darkThreshold < midThreshold
  const setDarkThreshold = (val) => {
    onChange((prev) => ({
      ...prev,
      darkThreshold: val,
      midThreshold: Math.max(prev.midThreshold, val + 1),
    }))
  }
  const setMidThreshold = (val) => {
    onChange((prev) => ({
      ...prev,
      midThreshold: val,
      darkThreshold: Math.min(prev.darkThreshold, val - 1),
    }))
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Grid */}
      <section className="flex flex-col gap-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400">Grid</h3>
        <Slider
          label="Dot pitch (px)"
          value={settings.spacing}
          min={4} max={24} step={1}
          onChange={set('spacing')}
          unit="px"
        />
      </section>

      {/* Thresholds */}
      <section className="flex flex-col gap-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400">Tonal Thresholds</h3>
        <Slider
          label="Dark / mid boundary"
          value={settings.darkThreshold}
          min={1} max={253}
          onChange={setDarkThreshold}
        />
        <Slider
          label="Mid / light boundary"
          value={settings.midThreshold}
          min={2} max={254}
          onChange={setMidThreshold}
        />
      </section>

      {/* Angles */}
      <section className="flex flex-col gap-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400">Screen Angles</h3>
        <Slider label="Dark layer angle" value={settings.darkAngle}   min={0} max={89} onChange={set('darkAngle')}  unit="°" />
        <Slider label="Mid layer angle"  value={settings.midAngle}    min={0} max={89} onChange={set('midAngle')}   unit="°" />
        <Slider label="Light layer angle" value={settings.lightAngle} min={0} max={89} onChange={set('lightAngle')} unit="°" />
      </section>

      {/* Colors */}
      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400">Layer Colors</h3>
        <ColorDot color={LAYER_COLORS.dark}  label="Dark layer" />
        <ColorDot color={LAYER_COLORS.mid}   label="Mid layer" />
        <ColorDot color={LAYER_COLORS.light} label="Light layer" />
      </section>

      {/* Background */}
      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400">Background</h3>
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={settings.backgroundColor}
            onChange={(e) => set('backgroundColor')(e.target.value)}
            className="w-8 h-8 rounded cursor-pointer border border-stone-300"
          />
          <span className="text-xs font-mono text-stone-500">{settings.backgroundColor}</span>
        </div>
      </section>
    </div>
  )
}

export { LAYER_COLORS }
