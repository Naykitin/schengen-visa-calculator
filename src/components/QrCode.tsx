import React, { useMemo } from 'react'
import qrcode from 'qrcode-generator'

/** Drawn on the device: the pairing link must not be sent to any QR service */
export const QrCode: React.FC<{ text: string; label: string }> = ({ text, label }) => {
  const { path, size } = useMemo(() => {
    const code = qrcode(0, 'M')
    code.addData(text)
    code.make()
    const count = code.getModuleCount()
    let d = ''
    for (let row = 0; row < count; row++)
      for (let column = 0; column < count; column++) if (code.isDark(row, column)) d += `M${column + 4} ${row + 4}h1v1h-1z`
    return { path: d, size: count + 8 } // 4 empty modules on each side are part of the standard
  }, [text])
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges" className="w-48 max-w-full h-auto rounded-xl bg-white">
      <path d={path} fill="#04191c" />
    </svg>
  )
}
