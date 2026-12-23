import type { TaskChartData } from '../../services/english/writingLab'

// fixed order; checked for colour-blind separation on the light and dark card colours, for at most 4 series
const FILL = [
  'fill-[#257de0] dark:fill-[#338ced]',
  'fill-[#f47230] dark:fill-[#e76624]',
  'fill-[#00b894] dark:fill-[#00a888]',
  'fill-[#f2a600] dark:fill-[#d28e05]',
]
const STROKE = [
  'stroke-[#257de0] dark:stroke-[#338ced]',
  'stroke-[#f47230] dark:stroke-[#e76624]',
  'stroke-[#00b894] dark:stroke-[#00a888]',
  'stroke-[#f2a600] dark:stroke-[#d28e05]',
]
const W = 360
const H = 230
const LEFT = 34
const TOP = 10
const BOTTOM = 26

function DataTable({ chart }: { chart: TaskChartData }) {
  const cell = 'border-b border-line px-2 py-1.5 text-right'
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs text-ink">
        <thead>
          <tr>
            <th className={`${cell} text-left`} />
            {chart.categories.map((c) => <th key={c} scope="col" className={cell}>{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {chart.series.map((s) => (
            <tr key={s.name}>
              <th scope="row" className={`${cell} text-left`}>{s.name}</th>
              {s.values.map((v, i) => <td key={i} className={`${cell} tabular-nums`}>{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Plot({ chart }: { chart: TaskChartData }) {
  const { type, categories, series, step } = chart
  const max = Math.ceil(Math.max(...series.flatMap((s) => s.values)) / step) * step
  const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step)
  const y = (v: number) => H - BOTTOM - (v / max) * (H - BOTTOM - TOP)
  const slot = (W - LEFT) / categories.length
  const mid = (i: number) => LEFT + slot * (i + 0.5)
  const bar = Math.min(24, (slot * 0.8) / series.length - 2)
  const label = (name: string, i: number, v: number) => <title>{`${name}, ${categories[i]}: ${v}`}</title>
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${chart.title}. Số liệu nằm trong bảng bên dưới.`} className="w-full max-w-lg">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={LEFT} x2={W} y1={y(t)} y2={y(t)} className="stroke-line" strokeWidth={1} />
          <text x={LEFT - 6} y={y(t) + 4} textAnchor="end" className="fill-muted text-[12px]">{t}</text>
        </g>
      ))}
      {categories.map((c, i) => (
        <text key={c} x={mid(i)} y={H - 8} textAnchor="middle" className="fill-muted text-[12px]">{c}</text>
      ))}
      {type === 'bar'
        ? series.map((s, n) =>
            s.values.map((v, i) => {
              const x = mid(i) + (n - series.length / 2) * (bar + 2) + 1
              const r = Math.min(4, y(0) - y(v))
              return (
                <path key={`${s.name}${i}`} className={FILL[n]} d={`M${x},${y(0)}V${y(v) + r}q0,${-r} ${r},${-r}h${bar - 2 * r}q${r},0 ${r},${r}V${y(0)}Z`}>
                  {label(s.name, i, v)}
                </path>
              )
            }),
          )
        : series.map((s, n) => (
            <g key={s.name}>
              <polyline fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className={STROKE[n]} points={s.values.map((v, i) => `${mid(i)},${y(v)}`).join(' ')} />
              {s.values.map((v, i) => (
                <g key={i}>
                  <circle cx={mid(i)} cy={y(v)} r={5} strokeWidth={2} className={`${FILL[n]} stroke-card`} />
                  {/* a hover target larger than the dot */}
                  <circle cx={mid(i)} cy={y(v)} r={12} fill="transparent">{label(s.name, i, v)}</circle>
                </g>
              ))}
            </g>
          ))}
    </svg>
  )
}

/** The figure of a Writing Task 1: a bar chart, a line graph or a table. */
export function TaskChart({ chart }: { chart: TaskChartData }) {
  return (
    <figure className="space-y-3 rounded-2xl border border-line bg-card p-4">
      <figcaption className="text-sm font-bold text-ink">
        {chart.title} <span className="font-normal text-muted">({chart.unit})</span>
      </figcaption>
      {chart.type === 'table' ? (
        <DataTable chart={chart} />
      ) : (
        <>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink">
            {chart.series.map((s, n) => (
              <li key={s.name} className="flex items-center gap-1.5">
                <svg viewBox="0 0 10 10" className="h-2.5 w-2.5" aria-hidden><rect width={10} height={10} rx={2} className={FILL[n]} /></svg>
                {s.name}
              </li>
            ))}
          </ul>
          <Plot chart={chart} />
          <details>
            <summary className="cursor-pointer text-xs font-semibold text-primary">Xem bảng số liệu</summary>
            <DataTable chart={chart} />
          </details>
        </>
      )}
      <p className="text-xs text-muted">Số liệu chỉ để luyện tập, không phải thống kê thật.</p>
    </figure>
  )
}
