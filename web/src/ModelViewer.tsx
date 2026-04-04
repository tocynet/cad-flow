import { useEffect, useRef, useState, useCallback } from 'react'
import * as OV from 'online-3d-viewer'

interface PartInfo {
  id: number
  name: string
  visible: boolean
}

interface ModelViewerProps {
  modelUrl: string | null
}

export function ModelViewer({ modelUrl }: ModelViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<OV.EmbeddedViewer | null>(null)
  const [parts, setParts] = useState<PartInfo[]>([])
  const [explodeValue, setExplodeValue] = useState(0)
  const originalPositionsRef = useRef<Map<number, { x: number; y: number; z: number }>>(
    new Map()
  )

  // パーツリストを取得
  const extractParts = useCallback(() => {
    const viewer = viewerRef.current
    if (!viewer) return

    const model = viewer.GetModel()
    if (!model) return

    const partList: PartInfo[] = []
    const rootNode = model.GetRootNode()

    // ノードを再帰的に列挙
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const enumerateNodes = (node: any, depth: number = 0) => {
      const name = node.GetName?.() || `Part ${node.GetId?.() ?? 0}`
      const id = node.GetId?.() ?? 0
      partList.push({
        id,
        name: depth > 0 ? '  '.repeat(depth - 1) + name : name,
        visible: true,
      })

      const childCount = node.ChildNodeCount?.() ?? 0
      for (let i = 0; i < childCount; i++) {
        const child = node.GetChildNode?.(i)
        if (child) {
          enumerateNodes(child, depth + 1)
        }
      }
    }

    enumerateNodes(rootNode, 0)
    setParts(partList)
  }, [])

  // パーツの表示/非表示を切り替え
  const togglePartVisibility = useCallback((partId: number) => {
    setParts((prev) =>
      prev.map((p) => (p.id === partId ? { ...p, visible: !p.visible } : p))
    )
  }, [])

  // 表示状態をビューアに反映
  useEffect(() => {
    const viewer = viewerRef.current?.GetViewer()
    if (!viewer || parts.length === 0) return

    const visibleIds = new Set(parts.filter((p) => p.visible).map((p) => p.id))

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    viewer.SetMeshesVisibility((meshUserData: any) => {
      // meshUserData.originalMeshInstance.id.nodeId でノード ID を取得
      const nodeId = meshUserData?.originalMeshInstance?.id?.nodeId
      if (nodeId === undefined) return true
      return visibleIds.has(nodeId)
    })
  }, [parts])

  // Explode view（爆発図）
  const applyExplode = useCallback((value: number) => {
    const viewer = viewerRef.current?.GetViewer()
    if (!viewer) return

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mainModel = (viewer as any).mainModel
    if (!mainModel?.GetRootObject) return

    const rootObject = mainModel.GetRootObject()
    if (!rootObject) return

    // Three.js オブジェクトを列挙して位置を調整
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rootObject.traverse((obj: any) => {
      if (!obj.isMesh) return

      // 元の位置を保存
      if (!originalPositionsRef.current.has(obj.id)) {
        originalPositionsRef.current.set(obj.id, {
          x: obj.position.x,
          y: obj.position.y,
          z: obj.position.z,
        })
      }

      const original = originalPositionsRef.current.get(obj.id)!

      // 中心からの方向ベクトル（位置が原点からどれだけ離れているか）
      const length = Math.sqrt(
        original.x * original.x + original.y * original.y + original.z * original.z
      )
      const direction =
        length > 0
          ? { x: original.x / length, y: original.y / length, z: original.z / length }
          : { x: 0, y: 0, z: 0 }

      // 爆発量を適用
      obj.position.set(
        original.x + direction.x * value * 50,
        original.y + direction.y * value * 50,
        original.z + direction.z * value * 50
      )
    })

    viewer.Render()
  }, [])

  useEffect(() => {
    applyExplode(explodeValue)
  }, [explodeValue, applyExplode])

  useEffect(() => {
    if (!containerRef.current) return

    // EmbeddedViewer を初期化
    const viewer = new OV.EmbeddedViewer(containerRef.current, {
      backgroundColor: new OV.RGBAColor(240, 240, 240, 255),
      defaultColor: new OV.RGBColor(100, 150, 200),
      onModelLoaded: () => {
        // モデル読み込み完了後にパーツリストを取得
        setTimeout(extractParts, 100)
      },
    })
    viewerRef.current = viewer

    return () => {
      if (viewerRef.current) {
        viewerRef.current.Destroy()
        viewerRef.current = null
      }
    }
  }, [extractParts])

  useEffect(() => {
    if (!viewerRef.current || !modelUrl) return

    // リセット
    setParts([])
    setExplodeValue(0)
    originalPositionsRef.current.clear()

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

  return (
    <div className="model-viewer-wrapper">
      <div ref={containerRef} className="model-viewer" />

      {/* コントロールパネル */}
      <div className="viewer-controls">
        {/* Explode スライダー */}
        <div className="control-group">
          <label>
            Explode: {Math.round(explodeValue * 100)}%
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={explodeValue}
              onChange={(e) => setExplodeValue(parseFloat(e.target.value))}
            />
          </label>
        </div>

        {/* パーツリスト */}
        {parts.length > 0 && (
          <div className="parts-list">
            <h4>Parts ({parts.length})</h4>
            <ul>
              {parts.slice(0, 20).map((part) => (
                <li key={part.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={part.visible}
                      onChange={() => togglePartVisibility(part.id)}
                    />
                    {part.name}
                  </label>
                </li>
              ))}
              {parts.length > 20 && <li>...and {parts.length - 20} more</li>}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
