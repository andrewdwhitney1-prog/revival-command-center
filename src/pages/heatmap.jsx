export default function Heatmap() {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
      <iframe
        src="https://revival-heatmap.surge.sh"
        title="Territory Heat Map"
        style={{ flex: 1, border: 'none', width: '100%', height: '100%', display: 'block' }}
        allow="fullscreen"
      />
    </div>
  )
}
