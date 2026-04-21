import { T, MONO, COND, OFFICE_COLORS } from './shared'

const STAGES = [
  { key: 'start_date',  label: 'START DATE SET',  tint: '#4CAF72' },
  { key: 'active',      label: 'PITCH PASS-OFF',  tint: '#D4A017' },
  { key: 'bootcamp_in', label: 'IN BOOTCAMP',     tint: '#00D4FF' },
]

export default function RecruitingPanel({ rows = [] }) {
  const byStage = STAGES.map(s => ({
    ...s,
    items: rows.filter(r => r.stage === s.key),
  }))

  return (
    <div style={{
      background: T.surface2,
      border: `1px solid ${T.border}`,
      borderRadius: 16,
      padding: '18px 20px',
      marginBottom: 16,
    }}>
      <div style={{
        display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
        marginBottom: 14,
      }}>
        <div style={{
          fontFamily: COND, fontSize: 15, fontWeight: 800,
          color: T.text, letterSpacing: '0.08em',
        }}>RECRUITING PIPELINE</div>
        <div style={{ fontFamily: MONO, fontSize: 9, color: T.muted, letterSpacing: '0.1em' }}>
          {rows.length} ACTIVE
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
        {byStage.map(stage => (
          <div key={stage.key} style={{
            background: 'rgba(255,255,255,0.03)',
            borderRadius: 10,
            padding: '12px 14px',
            borderTop: `2px solid ${stage.tint}`,
          }}>
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              marginBottom: 10,
            }}>
              <div style={{
                fontFamily: MONO, fontSize: 8.5, color: stage.tint,
                letterSpacing: '0.14em', fontWeight: 700,
              }}>{stage.label}</div>
              <div style={{
                fontFamily: COND, fontSize: 17, fontWeight: 900, color: T.text,
              }}>{stage.items.length}</div>
            </div>

            {stage.items.length === 0 ? (
              <div style={{
                fontFamily: MONO, fontSize: 9, color: T.muted,
                letterSpacing: '0.08em', padding: '6px 0',
              }}>—</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {stage.items.slice(0, 8).map((item, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    fontFamily: 'system-ui', fontSize: 11, color: T.text,
                  }}>
                    <span style={{ flexShrink: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.name}
                    </span>
                    <span style={{
                      fontFamily: MONO, fontSize: 8,
                      color: OFFICE_COLORS[item.office] || T.muted,
                      letterSpacing: '0.08em',
                      flexShrink: 0, marginLeft: 8,
                    }}>{item.office?.slice(0, 3).toUpperCase()}</span>
                  </div>
                ))}
                {stage.items.length > 8 && (
                  <div style={{ fontFamily: MONO, fontSize: 8.5, color: T.muted, marginTop: 4 }}>
                    +{stage.items.length - 8} more
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
