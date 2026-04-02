import { useEffect, useRef } from 'react'
import * as OV from 'online-3d-viewer'

interface ModelViewerProps {
  modelUrl: string | null
}

export function ModelViewer({ modelUrl }: ModelViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<OV.EmbeddedViewer | null>(null)

  useEffect(() => {
    if (!containerRef.current) return

    // EmbeddedViewer を初期化
    const viewer = new OV.EmbeddedViewer(containerRef.current, {
      backgroundColor: new OV.RGBAColor(240, 240, 240, 255),
      defaultColor: new OV.RGBColor(100, 150, 200),
    })
    viewerRef.current = viewer

    return () => {
      // クリーンアップ
      if (viewerRef.current) {
        viewerRef.current.Destroy()
        viewerRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (!viewerRef.current || !modelUrl) return

    // モデルを URL から読み込み
    const fullUrl = window.location.origin + modelUrl
    viewerRef.current.LoadModelFromUrlList([fullUrl])
  }, [modelUrl])

  // リサイズ対応
  useEffect(() => {
    const handleResize = () => {
      if (viewerRef.current) {
        viewerRef.current.Resize()
      }
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return <div ref={containerRef} className="model-viewer" />
}
