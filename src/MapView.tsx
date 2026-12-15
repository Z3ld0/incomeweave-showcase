import { Fragment, useId, useMemo, useState, type CSSProperties } from 'react'
import {
  ArrowCounterClockwise,
  ArrowDownRight,
  Briefcase,
  ChartLineUp,
  Code,
  DotsThree,
  Handshake,
  House,
  Monitor,
  PencilSimple,
  Storefront,
} from '@phosphor-icons/react'
import type { Locale, Source, Summary } from './types'
import { choose } from './i18n'
import { money, numeric, percent } from './money'
import './map.css'

type MapViewProps = {
  locale: Locale
  summary: Summary
  onToggle: (id: string) => void
  onEdit: (source: Source) => void
  onExpenses: () => void
  onReset: () => void
  onAdd: () => void
  guide?: { interactive: boolean; toggleLabel: string }
}

type Copy = {
  monthlyFlow: string
  map: string
  list: string
  restore: string
  netMonthly: string
  baseline: string
  activeSources: string
  source: string
  amount: string
  monthly: string
  payer: string
  percentOfBaseline: string
  included: string
  excluded: string
  enable: string
  disable: string
  edit: string
  sourceDetails: string
  frequency: string
  hours: string
  stability: string
  kind: string
  coverage: string
  coverageNow: string
  coverageBefore: string
  essentials: string
  editEssentials: string
  gap: string
  fullyCovered: string
  setEssentials: string
  concentration: string
  sources: string
  payers: string
  extras: string
  noExtras: string
  noSources: string
  noSourcesDetail: string
  addSource: string
  noFlow: string
  noFlowDetail: string
  noIncome: string
  noData: string
  flowDescription: string
  addFirstSource: string
  originalAmount: string
  perPeriod: string
  low: string
  medium: string
  high: string
  months: string
  lost: string
  monthlyLoss: string
  share: string
  typeNames: string[]
  frequencyNames: Record<Source['frequency'], string>
}

const COPY: Record<Locale, Copy> = {
  'en-CA': {
    monthlyFlow: 'Monthly flow',
    map: 'Map',
    list: 'List',
    restore: 'Restore all',
    netMonthly: 'Net monthly income',
    baseline: 'before changes',
    activeSources: 'active sources',
    source: 'Source',
    amount: 'Amount',
    monthly: 'Monthly',
    payer: 'Payer',
    percentOfBaseline: 'of baseline',
    included: 'Included',
    excluded: 'Excluded',
    enable: 'Include',
    disable: 'Exclude',
    edit: 'Edit',
    sourceDetails: 'Source details',
    frequency: 'Frequency',
    hours: 'Hours per week',
    stability: 'Stability',
    kind: 'Type',
    coverage: 'Expense coverage',
    coverageNow: 'Now',
    coverageBefore: 'Before',
    essentials: 'Essential expenses',
    editEssentials: 'Edit',
    gap: 'Monthly gap',
    fullyCovered: 'Covered',
    setEssentials: 'Set essentials to see coverage',
    concentration: 'Income concentration',
    sources: 'By source',
    payers: 'By payer',
    extras: 'Bonuses and one-time income',
    noExtras: 'No additional income yet.',
    noSources: 'Start with one source.',
    noSourcesDetail: 'Add the income you want to include in this map.',
    addSource: 'Add income source',
    noFlow: 'No monthly flow to draw.',
    noFlowDetail: 'Add a monthly amount to one of your sources to see it here.',
    noIncome: 'No income',
    noData: 'Not set',
    flowDescription:
      'Income sources converge into your current net monthly income.',
    addFirstSource: 'Add first source',
    originalAmount: 'Entered amount',
    perPeriod: 'per period',
    low: 'Low',
    medium: 'Medium',
    high: 'High',
    months: 'per month',
    lost: 'Paused income',
    monthlyLoss: 'lost per month',
    share: 'Share',
    typeNames: [
      'Employment',
      'Services',
      'Business',
      'Digital',
      'Affiliate',
      'Rental',
      'Investments',
    ],
    frequencyNames: {
      weekly: 'Weekly',
      biweekly: 'Every two weeks',
      twiceMonthly: 'Twice a month',
      monthly: 'Monthly',
      quarterly: 'Quarterly',
      yearly: 'Yearly',
      bonus: 'Bonus',
      once: 'One time',
    },
  },
  'es-MX': {
    monthlyFlow: 'Flujo mensual',
    map: 'Mapa',
    list: 'Lista',
    restore: 'Restablecer',
    netMonthly: 'Ingreso neto mensual',
    baseline: 'antes de cambios',
    activeSources: 'fuentes activas',
    source: 'Fuente',
    amount: 'Monto',
    monthly: 'Mensual',
    payer: 'Pagador',
    percentOfBaseline: 'de la base',
    included: 'Incluida',
    excluded: 'Excluida',
    enable: 'Incluir',
    disable: 'Excluir',
    edit: 'Editar',
    sourceDetails: 'Detalles de la fuente',
    frequency: 'Frecuencia',
    hours: 'Horas por semana',
    stability: 'Estabilidad',
    kind: 'Tipo',
    coverage: 'Cobertura de gastos',
    coverageNow: 'Ahora',
    coverageBefore: 'Antes',
    essentials: 'Gastos esenciales',
    editEssentials: 'Editar',
    gap: 'Brecha mensual',
    fullyCovered: 'Cubierto',
    setEssentials: 'Indica tus gastos para ver la cobertura',
    concentration: 'Concentración del ingreso',
    sources: 'Por fuente',
    payers: 'Por pagador',
    extras: 'Bonos e ingresos únicos',
    noExtras: 'Aún no hay ingresos adicionales.',
    noSources: 'Empieza con una fuente.',
    noSourcesDetail: 'Agrega los ingresos que quieres incluir en este mapa.',
    addSource: 'Agregar fuente de ingreso',
    noFlow: 'No hay flujo mensual para dibujar.',
    noFlowDetail: 'Agrega un monto mensual a una fuente para verlo aquí.',
    noIncome: 'Sin ingresos',
    noData: 'Sin definir',
    flowDescription:
      'Las fuentes de ingreso convergen en tu ingreso neto mensual actual.',
    addFirstSource: 'Agregar primera fuente',
    originalAmount: 'Monto ingresado',
    perPeriod: 'por periodo',
    low: 'Baja',
    medium: 'Media',
    high: 'Alta',
    months: 'al mes',
    lost: 'Ingreso pausado',
    monthlyLoss: 'perdidos al mes',
    share: 'Participación',
    typeNames: [
      'Empleo',
      'Servicios',
      'Negocio',
      'Digital',
      'Afiliación',
      'Renta',
      'Inversiones',
    ],
    frequencyNames: {
      weekly: 'Semanal',
      biweekly: 'Cada dos semanas',
      twiceMonthly: 'Dos veces al mes',
      monthly: 'Mensual',
      quarterly: 'Trimestral',
      yearly: 'Anual',
      bonus: 'Bono',
      once: 'Una vez',
    },
  },
  'fr-CA': {
    monthlyFlow: 'Flux mensuel',
    map: 'Carte',
    list: 'Liste',
    restore: 'Tout rétablir',
    netMonthly: 'Revenu net mensuel',
    baseline: 'avant les changements',
    activeSources: 'sources actives',
    source: 'Source',
    amount: 'Montant',
    monthly: 'Mensuel',
    payer: 'Payeur',
    percentOfBaseline: 'du total de départ',
    included: 'Incluse',
    excluded: 'Exclue',
    enable: 'Inclure',
    disable: 'Exclure',
    edit: 'Modifier',
    sourceDetails: 'Détails de la source',
    frequency: 'Fréquence',
    hours: 'Heures par semaine',
    stability: 'Stabilité',
    kind: 'Type',
    coverage: 'Couverture des dépenses',
    coverageNow: 'Maintenant',
    coverageBefore: 'Avant',
    essentials: 'Dépenses essentielles',
    editEssentials: 'Modifier',
    gap: 'Écart mensuel',
    fullyCovered: 'Couvert',
    setEssentials: 'Indiquez vos dépenses pour calculer la couverture',
    concentration: 'Concentration des revenus',
    sources: 'Par source',
    payers: 'Par payeur',
    extras: 'Primes et revenus ponctuels',
    noExtras: 'Aucun revenu supplémentaire pour le moment.',
    noSources: 'Commencez par une source.',
    noSourcesDetail: 'Ajoutez les revenus à inclure dans cette carte.',
    addSource: 'Ajouter une source de revenu',
    noFlow: 'Aucun flux mensuel à afficher.',
    noFlowDetail: 'Ajoutez un montant mensuel à une source pour le voir ici.',
    noIncome: 'Aucun revenu',
    noData: 'Non défini',
    flowDescription:
      'Les sources de revenu convergent vers votre revenu net mensuel actuel.',
    addFirstSource: 'Ajouter la première source',
    originalAmount: 'Montant saisi',
    perPeriod: 'par période',
    low: 'Faible',
    medium: 'Moyenne',
    high: 'Élevée',
    months: 'par mois',
    lost: 'Revenu en pause',
    monthlyLoss: 'perdus par mois',
    share: 'Part',
    typeNames: [
      'Emploi',
      'Services',
      'Entreprise',
      'Numérique',
      'Affiliation',
      'Location',
      'Placements',
    ],
    frequencyNames: {
      weekly: 'Hebdomadaire',
      biweekly: 'Toutes les deux semaines',
      twiceMonthly: 'Deux fois par mois',
      monthly: 'Mensuelle',
      quarterly: 'Trimestrielle',
      yearly: 'Annuelle',
      bonus: 'Prime',
      once: 'Unique',
    },
  },
}

const SOURCE_COLORS = [
  '#ff399d',
  '#dc58ff',
  '#935bff',
  '#ab72ff',
  '#e375ef',
  '#786aff',
  '#9758ff',
]

function colorFor(kind: number): string {
  const colorIndex = Number.isFinite(kind)
    ? Math.abs(Math.trunc(kind)) % SOURCE_COLORS.length
    : 0
  return SOURCE_COLORS[colorIndex]
}

function SourceIcon({ kind }: { kind: number }) {
  const iconProps = {
    size: 18,
    weight: 'regular' as const,
    'aria-hidden': true as const,
  }
  switch (kind) {
    case 0:
      return <Briefcase {...iconProps} />
    case 1:
      return <Handshake {...iconProps} />
    case 2:
      return <Storefront {...iconProps} />
    case 3:
      return <Monitor {...iconProps} />
    case 4:
      return <Code {...iconProps} />
    case 5:
      return <House {...iconProps} />
    case 6:
      return <ChartLineUp {...iconProps} />
    default:
      return <DotsThree {...iconProps} />
  }
}

function safeRatio(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
}

function proportionalShares(rows: Summary['rows']): number[] {
  if (rows.length === 0) return []
  const declared = rows.map((row) => safeRatio(row.share))
  const declaredTotal = declared.reduce((total, share) => total + share, 0)
  if (declaredTotal > 0) return declared.map((share) => share / declaredTotal)

  const amounts = rows.map((row) => (row.monthly > 0n ? row.monthly : 0n))
  const total = amounts.reduce((sum, amount) => sum + amount, 0n)
  if (total === 0n) return amounts.map(() => 0)
  const precision = 1_000_000_000_000n
  return amounts.map(
    (amount) => Number((amount * precision) / total) / Number(precision),
  )
}

function svgRibbonPath(startY: number, endY: number, width: number): string {
  const half = width / 2
  return `M 12 ${startY - half} C 475 ${startY - half}, 495 ${endY - half}, 988 ${endY - half} L 988 ${endY + half} C 495 ${endY + half}, 475 ${startY + half}, 12 ${startY + half} Z`
}

function mobileRibbonPath(
  startX: number,
  endX: number,
  startWidth: number,
  endWidth: number,
): string {
  const startLeft = startX - startWidth / 2
  const startRight = startX + startWidth / 2
  const endLeft = endX - endWidth / 2
  const endRight = endX + endWidth / 2
  return `M ${startLeft} 12 C ${startLeft} 82, ${endLeft} 128, ${endLeft} 190 L ${endRight} 190 C ${endRight} 128, ${startRight} 82, ${startRight} 12 Z`
}

function ShareBars({
  items,
  emptyLabel,
  locale,
}: {
  items: Array<{ id: string; label: string; share: number; color: string }>
  emptyLabel: string
  locale: Locale
}) {
  if (items.length === 0) return <p className="mv-smallEmpty">{emptyLabel}</p>
  return (
    <ul className="mv-shareList">
      {items.map((item) => (
        <li className="mv-shareItem" key={item.id}>
          <div className="mv-shareLabel">
            <span>{item.label}</span>
            <span>{percent(item.share, locale)}</span>
          </div>
          <div className="mv-shareTrack" aria-hidden="true">
            <span
              style={{
                width: `${safeRatio(item.share) * 100}%`,
                backgroundColor: item.color,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

export default function MapView({
  locale,
  summary,
  onToggle,
  onEdit,
  onExpenses,
  onReset,
  onAdd,
  guide,
}: MapViewProps) {
  const [mode, setMode] = useState<'map' | 'list'>('map')
  const uid = `mv${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const copy = COPY[locale]
  const shares = useMemo(() => proportionalShares(summary.rows), [summary.rows])
  const totalShare = shares.reduce((total, share) => total + share, 0)
  const chartHeight = Math.max(164, summary.rows.length * 82)
  const rowSize = chartHeight / Math.max(1, summary.rows.length)
  const maxShare = shares.reduce((largest, v) => Math.max(largest, v), 0)
  const destinationSpan = Math.min(106, (rowSize * 0.83) / (maxShare || 1))
  const monthlyLoss = summary.lost > 0n ? summary.lost : 0n
  const activeCount = summary.rows.filter((row) => row.enabled).length
  const hasFlow = totalShare > 0
  const sumWeights = shares.reduce((total, share) => total + share, 0) || 1
  let destinationOffset = -destinationSpan / 2
  const bands = summary.rows.map((row, index) => {
    const normalizedShare = shares[index] / sumWeights
    const width = normalizedShare * destinationSpan
    const startY =
      chartHeight * ((index + 0.5) / Math.max(summary.rows.length, 1))
    const endY = chartHeight / 2 + destinationOffset + width / 2
    destinationOffset += width
    return {
      row,
      share: normalizedShare,
      width,
      startY,
      endY,
      color: colorFor(row.kind),
      gradientId: `${uid}-gradient-${index}`,
      clipId: `${uid}-clip-${index}`,
    }
  })
  const mobileSpan = 114
  let mobileOffset = -mobileSpan / 2
  const mobileBands = bands.map((band, index) => {
    const width = band.share * mobileSpan
    const endX = 180 + mobileOffset + width / 2
    const space = (360 - mobileSpan) / Math.max(bands.length, 1)
    const startX =
      space * (index + 0.5) + mobileOffset + mobileSpan / 2 + width / 2
    mobileOffset += width
    return {
      ...band,
      mobileWidth: width,
      mobileStartX: startX,
      mobileEndX: endX,
    }
  })
  const enabledGroups = summary.groups.filter((group) => group.currentShare > 0)
  const topSources = summary.rows
    .filter((row) => row.enabled && row.currentShare > 0)
    .map((row, index) => ({
      row,
      share: safeRatio(row.currentShare),
      color: colorFor(row.kind),
      index,
    }))
    .sort((left, right) => right.share - left.share)
  const topGroups = enabledGroups
    .map((group) => ({ group, share: safeRatio(group.currentShare) }))
    .sort((left, right) => right.share - left.share)

  const getFrequency = (source: Source) => copy.frequencyNames[source.frequency]
  const getStability = (source: Source) =>
    source.stability === 'low'
      ? copy.low
      : source.stability === 'high'
        ? copy.high
        : copy.medium
  const getKindName = (source: Source) =>
    copy.typeNames[source.kind] ?? copy.source

  const renderToggle = (source: Source) =>
    guide && (!guide.interactive || source.id !== summary.rows[0].id) ? null : (
      <button
        type="button"
        role="switch"
        className={`mv-switch ${source.enabled ? 'is-on' : ''}`}
        aria-checked={source.enabled}
        aria-label={
          guide?.toggleLabel ??
          (source.enabled ? copy.disable : copy.enable) + ' ' + source.name
        }
        onClick={() => onToggle(source.id)}
      >
        <span className="mv-switchThumb" />
      </button>
    )

  const renderSourceRows = () => (
    <ul className="mv-sourceNodes" aria-label={copy.sources}>
      {summary.rows.map((row) => (
        <li
          className={`mv-sourceNode ${row.enabled ? '' : 'is-excluded'}`}
          key={row.id}
          style={{ '--mv-source-color': colorFor(row.kind) } as CSSProperties}
        >
          {renderToggle(row)}
          <button
            className="mv-desktopEdit"
            disabled={!!guide}
            onClick={() => onEdit(row)}
          >
            <span className="mv-sourceIcon">
              <SourceIcon kind={row.kind} />
              {!guide && (
                <span className="mv-visuallyHidden">{copy.edit} </span>
              )}
            </span>
            <span className="mv-sourceMain">
              <span className="mv-sourceName">{row.name}</span>
              <span className="mv-sourceAmount">
                {money(row.monthly, summary.currency, locale)}
              </span>
            </span>
          </button>
          <span className="mv-sourceShare" title={copy.percentOfBaseline}>
            {percent(row.share, locale)}
          </span>
        </li>
      ))}
    </ul>
  )

  const renderDesktopFlow = () => (
    <svg
      className="mv-flowSvg mv-flowDesktop"
      viewBox={`0 0 1000 ${chartHeight}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={copy.flowDescription}
    >
      <title>{copy.monthlyFlow}</title>
      <desc>{copy.flowDescription}</desc>
      <defs>
        <pattern
          id={`${uid}-dots`}
          width="18"
          height="18"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1" cy="1" r="0.8" fill="#8685a9" fillOpacity="0.19" />
        </pattern>
        <radialGradient id={`${uid}-arrival-aura`}>
          <stop offset="0" stopColor="#8e50ed" stopOpacity="0.29" />
          <stop offset="1" stopColor="#8e50ed" stopOpacity="0" />
        </radialGradient>
        {bands.map((band) => (
          <Fragment key={band.gradientId}>
            <linearGradient id={band.gradientId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor={band.color} />
              <stop offset="0.42" stopColor={band.color} stopOpacity="0.65" />
              <stop offset="0.76" stopColor="#ab43ff" stopOpacity="0.9" />
              <stop offset="1" stopColor="#9564ff" stopOpacity="0.94" />
            </linearGradient>
            <clipPath id={band.clipId}>
              <path d={svgRibbonPath(band.startY, band.endY, band.width)} />
            </clipPath>
          </Fragment>
        ))}
      </defs>
      <rect width="1000" height={chartHeight} fill={`url(#${uid}-dots)`} />
      {hasFlow && (
        <ellipse
          cx="900"
          cy={chartHeight / 2}
          rx="280"
          ry={destinationSpan * 1.45}
          fill={`url(#${uid}-arrival-aura)`}
        />
      )}
      {bands.map((band) => {
        const opacity = band.row.enabled ? 0.94 : 0.24
        const threadCount = Math.max(2, Math.round(band.width / 1.55))
        return (
          <g key={band.row.id} opacity={opacity}>
            {band.width > 0 && (
              <path
                d={svgRibbonPath(band.startY, band.endY, band.width)}
                fill={`url(#${band.gradientId})`}
              />
            )}
            {band.width > 0 && (
              <g clipPath={`url(#${band.clipId})`}>
                {Array.from({ length: threadCount }, (_, thread) => {
                  const amount = thread / (threadCount - 1)
                  const offset = -band.width / 2 + band.width * amount
                  return (
                    <path
                      key={thread}
                      d={`M 12 ${band.startY + offset} C 475 ${band.startY + offset}, 495 ${band.endY + offset}, 988 ${band.endY + offset}`}
                      fill="none"
                      stroke={thread % 3 === 0 ? '#fff1ff' : '#1c1236'}
                      strokeOpacity={thread % 3 === 0 ? 0.44 : 0.48}
                      strokeWidth="0.7"
                    />
                  )
                })}
              </g>
            )}
          </g>
        )
      })}
      {hasFlow && (
        <line
          x1="990"
          y1={chartHeight / 2 - destinationSpan / 2}
          x2="990"
          y2={chartHeight / 2 + destinationSpan / 2}
          stroke="#8e70ff"
          strokeOpacity="0.76"
          strokeWidth="1.2"
        />
      )}
    </svg>
  )

  const renderMobileFlow = () => (
    <svg
      className="mv-flowSvg mv-flowMobile"
      viewBox="0 0 360 208"
      preserveAspectRatio="none"
      role="img"
      aria-label={copy.flowDescription}
    >
      <title>{copy.monthlyFlow}</title>
      <desc>{copy.flowDescription}</desc>
      <defs>
        <pattern
          id={`${uid}-mobile-dots`}
          width="18"
          height="18"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1" cy="1" r="0.8" fill="#8685a9" fillOpacity="0.19" />
        </pattern>
        <radialGradient id={`${uid}-mobile-aura`}>
          <stop offset="0" stopColor="#8e50ed" stopOpacity="0.28" />
          <stop offset="1" stopColor="#8e50ed" stopOpacity="0" />
        </radialGradient>
        {mobileBands.map((band) => (
          <linearGradient
            key={band.gradientId}
            id={`${band.gradientId}-mobile`}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop offset="0" stopColor={band.color} />
            <stop offset="0.6" stopColor="#a34de4" stopOpacity="0.88" />
            <stop offset="1" stopColor="#9564ff" stopOpacity="0.94" />
          </linearGradient>
        ))}
      </defs>
      <rect width="360" height="208" fill={`url(#${uid}-mobile-dots)`} />
      {hasFlow && (
        <ellipse
          cx="180"
          cy="190"
          rx="92"
          ry="26"
          fill={`url(#${uid}-mobile-aura)`}
        />
      )}
      {mobileBands.map((band) => (
        <g key={band.row.id} opacity={band.row.enabled ? 0.92 : 0.24}>
          {band.mobileWidth > 0 && (
            <path
              d={mobileRibbonPath(
                band.mobileStartX,
                band.mobileEndX,
                band.mobileWidth,
                band.mobileWidth,
              )}
              fill={`url(#${band.gradientId}-mobile)`}
            />
          )}
          {band.mobileWidth > 0 &&
            Array.from(
              {
                length:
                  band.mobileWidth > 32 ? 9 : band.mobileWidth > 12 ? 5 : 2,
              },
              (_, thread) => {
                const count =
                  band.mobileWidth > 32 ? 9 : band.mobileWidth > 12 ? 5 : 2
                const offset =
                  -band.mobileWidth / 2 +
                  (band.mobileWidth * thread) / (count - 1)
                return (
                  <path
                    key={thread}
                    d={`M ${band.mobileStartX + offset} 12 C ${band.mobileStartX + offset} 82, ${band.mobileEndX + offset} 128, ${band.mobileEndX + offset} 190`}
                    fill="none"
                    stroke={thread % 2 ? '#fff1ff' : '#211637'}
                    strokeOpacity={thread % 2 ? 0.36 : 0.35}
                    strokeWidth="0.7"
                  />
                )
              },
            )}
          <circle
            cx={band.mobileStartX}
            cy="12"
            r={Math.max(2, Math.min(5, band.mobileWidth * 0.12))}
            fill={band.color}
          />
        </g>
      ))}
      {hasFlow && (
        <line
          x1={180 - mobileSpan / 2}
          y1="190"
          x2={180 + mobileSpan / 2}
          y2="190"
          stroke="#8e70ff"
          strokeOpacity="0.82"
          strokeWidth="1.3"
        />
      )}
    </svg>
  )

  return (
    <section className="mv-root" aria-label={copy.monthlyFlow}>
      <div className="mv-flowPanel">
        {!guide && (
          <div className="mv-panelHeader">
            <div className="mv-panelHeading">
              <span className="mv-eyebrow">{copy.monthlyFlow}</span>
              <span className="mv-panelSubhead">
                {activeCount}{' '}
                {activeCount === 1
                  ? choose(
                      locale,
                      'active source',
                      'fuente activa',
                      'source active',
                    )
                  : copy.activeSources}
              </span>
            </div>
            <div className="mv-panelTools">
              <button
                type="button"
                className="mv-resetButton"
                aria-label={copy.restore}
                onClick={onReset}
              >
                <ArrowCounterClockwise
                  size={15}
                  weight="regular"
                  aria-hidden="true"
                />
                <span>{copy.restore}</span>
              </button>
              <div
                className="mv-viewSwitch"
                role="group"
                aria-label={copy.monthlyFlow}
              >
                <button
                  type="button"
                  aria-pressed={mode === 'map'}
                  className={mode === 'map' ? 'is-selected' : ''}
                  onClick={() => setMode('map')}
                >
                  {copy.map}
                </button>
                <button
                  type="button"
                  aria-pressed={mode === 'list'}
                  className={mode === 'list' ? 'is-selected' : ''}
                  onClick={() => setMode('list')}
                >
                  {copy.list}
                </button>
              </div>
            </div>
          </div>
        )}

        {mode === 'map' && summary.rows.length > 0 && (
          <div className="mv-mapContent">
            <div
              className="mv-desktopMap"
              style={
                { '--mv-chart-height': `${chartHeight}px` } as CSSProperties
              }
            >
              {renderSourceRows()}
              {hasFlow ? (
                renderDesktopFlow()
              ) : (
                <div className="mv-flowEmpty">
                  <span>{copy.noFlow}</span>
                  <small>{copy.noFlowDetail}</small>
                </div>
              )}
              <div className="mv-netNode" aria-live={guide ? 'off' : 'polite'}>
                <span className="mv-netIndicator" aria-hidden="true">
                  <ChartLineUp size={16} weight="regular" />
                </span>
                <span className="mv-netLabel">{copy.netMonthly}</span>
                <strong>
                  {money(summary.current, summary.currency, locale)}
                </strong>
                {summary.current !== summary.total && (
                  <span className="mv-netBaseline">
                    {copy.coverageBefore} ·{' '}
                    {money(summary.total, summary.currency, locale)}
                  </span>
                )}
                {monthlyLoss > 0n && (
                  <span className="mv-lossTag">
                    <ArrowDownRight
                      size={13}
                      weight="bold"
                      aria-hidden="true"
                    />{' '}
                    {money(monthlyLoss, summary.currency, locale)}{' '}
                    {copy.monthlyLoss}
                  </span>
                )}
              </div>
            </div>
            <div className="mv-mobileMap">
              <ul className="mv-mobileSources" aria-label={copy.activeSources}>
                {summary.rows.map((row) => (
                  <li
                    className={`mv-mobileSource ${row.enabled ? '' : 'is-excluded'}`}
                    key={row.id}
                    style={
                      {
                        '--mv-source-color': colorFor(row.kind),
                      } as CSSProperties
                    }
                  >
                    <button
                      type="button"
                      className="mv-mobileEdit"
                      disabled={!!guide}
                      onClick={() => onEdit(row)}
                    >
                      <span className="mv-sourceIcon">
                        <SourceIcon kind={row.kind} />
                        {!guide && (
                          <span className="mv-visuallyHidden">
                            {copy.edit}{' '}
                          </span>
                        )}
                      </span>
                      <span className="mv-mobileSourceText">
                        <span className="mv-mobileName">{row.name}</span>
                        <span>
                          {money(row.monthly, summary.currency, locale)}
                        </span>
                      </span>
                    </button>
                    <span className="mv-mobileSourceEnd">
                      <span>{percent(row.share, locale)}</span>
                      {renderToggle(row)}
                    </span>
                  </li>
                ))}
              </ul>
              {hasFlow ? (
                renderMobileFlow()
              ) : (
                <div className="mv-flowEmpty mv-mobileFlowEmpty">
                  <span>{copy.noFlow}</span>
                  <small>{copy.noFlowDetail}</small>
                </div>
              )}
              <div
                className="mv-mobileNetNode"
                aria-live={guide ? 'off' : 'polite'}
              >
                <span className="mv-netIndicator" aria-hidden="true">
                  <ChartLineUp size={15} weight="regular" />
                </span>
                <span>
                  <small>{copy.netMonthly}</small>
                  <strong>
                    {money(summary.current, summary.currency, locale)}
                  </strong>
                </span>
                {monthlyLoss > 0n && (
                  <span className="mv-lossTag">
                    <ArrowDownRight
                      size={13}
                      weight="bold"
                      aria-hidden="true"
                    />
                    <span>
                      −{money(monthlyLoss, summary.currency, locale)}
                      <br />
                      {copy.monthlyLoss}
                    </span>
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {mode === 'map' && summary.rows.length === 0 && (
          <div className="mv-emptyState">
            <span className="mv-emptyIcon">
              <ChartLineUp size={20} weight="regular" aria-hidden="true" />
            </span>
            <strong>{copy.noSources}</strong>
            <p>{copy.noSourcesDetail}</p>
            <button type="button" className="mv-addButton" onClick={onAdd}>
              {copy.addFirstSource}
            </button>
          </div>
        )}

        {mode === 'list' && (
          <div className="mv-tableWrap">
            <div className="mv-list-total" aria-live={guide ? 'off' : 'polite'}>
              {copy.netMonthly} ·{' '}
              {money(summary.current, summary.currency, locale)}
              {monthlyLoss > 0n && (
                <span> − {money(monthlyLoss, summary.currency, locale)}</span>
              )}
            </div>
            {summary.rows.length === 0 ? (
              <div className="mv-emptyState mv-listEmpty">
                <strong>{copy.noSources}</strong>
                <p>{copy.noSourcesDetail}</p>
                <button type="button" className="mv-addButton" onClick={onAdd}>
                  {copy.addFirstSource}
                </button>
              </div>
            ) : (
              <table className="mv-table">
                <thead>
                  <tr>
                    <th scope="col">{copy.source}</th>
                    <th scope="col">{copy.kind}</th>
                    <th scope="col">{copy.payer}</th>
                    <th scope="col">{copy.frequency}</th>
                    <th scope="col">{copy.monthly}</th>
                    <th scope="col">{copy.share}</th>
                    <th scope="col">{copy.hours}</th>
                    <th scope="col">{copy.stability}</th>
                    <th scope="col">
                      <span className="mv-visuallyHidden">{copy.edit}</span>
                    </th>
                    <th scope="col">
                      <span className="mv-visuallyHidden">{copy.included}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {summary.rows.map((row) => (
                    <tr
                      className={row.enabled ? '' : 'is-excluded'}
                      key={row.id}
                    >
                      <th scope="row">
                        <span className="mv-tableSource">
                          <span
                            className="mv-sourceIcon"
                            style={
                              {
                                '--mv-source-color': colorFor(row.kind),
                              } as CSSProperties
                            }
                          >
                            <SourceIcon kind={row.kind} />
                          </span>
                          <span>{row.name}</span>
                        </span>
                      </th>
                      <td>{getKindName(row)}</td>
                      <td>{row.payer || '—'}</td>
                      <td>{getFrequency(row)}</td>
                      <td className="mv-tableMoney">
                        {money(row.monthly, summary.currency, locale)}
                      </td>
                      <td>{percent(row.share, locale)}</td>
                      <td>{numeric(row.hours, locale)}</td>
                      <td>{getStability(row)}</td>
                      <td>
                        <button
                          type="button"
                          className="mv-iconButton"
                          aria-label={`${copy.edit} ${row.name}`}
                          onClick={() => onEdit(row)}
                        >
                          <PencilSimple size={16} aria-hidden="true" />
                        </button>
                      </td>
                      <td>{renderToggle(row)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {!guide && (
          <div className="mv-insights">
            <section className="mv-insight mv-essentials">
              <div className="mv-insightTop">
                <span>{copy.essentials}</span>
                <button
                  type="button"
                  className="mv-textButton"
                  onClick={onExpenses}
                >
                  {copy.editEssentials}
                </button>
              </div>
              <strong className="mv-insightValue">
                {summary.essentials === null
                  ? copy.noData
                  : money(summary.essentials, summary.currency, locale)}
              </strong>
              <span className="mv-insightNote">{copy.months}</span>
            </section>
            <section className="mv-insight mv-coverage">
              <div className="mv-insightTop">
                <span>{copy.coverage}</span>
              </div>
              <strong className="mv-insightValue">
                {summary.coverage === null
                  ? '—'
                  : percent(summary.coverage, locale)}
              </strong>
              <div className="mv-coverageMeta">
                <span>
                  {copy.coverageBefore}{' '}
                  <b>
                    {summary.baselineCoverage === null
                      ? '—'
                      : percent(summary.baselineCoverage, locale)}
                  </b>
                </span>
                {summary.gap !== null && summary.gap > 0n ? (
                  <span className="mv-gapValue">
                    {copy.gap}{' '}
                    <b>{money(summary.gap, summary.currency, locale)}</b>
                  </span>
                ) : summary.essentials === null ? (
                  <span>{copy.setEssentials}</span>
                ) : (
                  <span className="mv-coveredValue">{copy.fullyCovered}</span>
                )}
              </div>
            </section>
            <section className="mv-insight mv-concentration">
              <div className="mv-insightTop">
                <span>
                  {copy.concentration}
                  {monthlyLoss > 0n ? ' · ' + copy.coverageNow : ''}
                </span>
              </div>
              <div className="mv-concentrationColumns">
                <div>
                  <span className="mv-miniHeading">{copy.sources}</span>
                  <ShareBars
                    items={topSources.map(({ row, share, color }) => ({
                      id: row.id,
                      label: row.name,
                      share,
                      color,
                    }))}
                    emptyLabel={copy.noIncome}
                    locale={locale}
                  />
                </div>
                <div>
                  <span className="mv-miniHeading">{copy.payers}</span>
                  <ShareBars
                    items={topGroups.map(({ group, share }, index) => ({
                      id: `${group.payer}-${index}`,
                      label: group.payer,
                      share,
                      color: colorFor(
                        summary.rows.find(
                          (row) =>
                            row.payer.trim().toLowerCase() ===
                            group.payer.trim().toLowerCase(),
                        )?.kind ?? index,
                      ),
                    }))}
                    emptyLabel={copy.noIncome}
                    locale={locale}
                  />
                </div>
              </div>
            </section>
          </div>
        )}
      </div>

      {!guide && (
        <section
          className="mv-extrasPanel"
          aria-labelledby={`${uid}-extras-heading`}
        >
          <div className="mv-extrasHeader">
            <div>
              <span className="mv-eyebrow" id={`${uid}-extras-heading`}>
                {copy.extras}
              </span>
              <span className="mv-panelSubhead">{summary.extras.length}</span>
            </div>
            {summary.extras.length > 0 && (
              <span className="mv-extrasCaption">{copy.originalAmount}</span>
            )}
          </div>
          {summary.extras.length === 0 ? (
            <p className="mv-extrasEmpty">{copy.noExtras}</p>
          ) : (
            <ul className="mv-extraList">
              {summary.extras.map((extra) => (
                <li
                  className={`mv-extraRow ${extra.enabled ? '' : 'is-excluded'}`}
                  key={extra.id}
                >
                  <span
                    className="mv-sourceIcon"
                    style={
                      {
                        '--mv-source-color': colorFor(extra.kind),
                      } as CSSProperties
                    }
                  >
                    <SourceIcon kind={extra.kind} />
                  </span>
                  <span className="mv-extraMain">
                    <span className="mv-extraName">{extra.name}</span>
                    <span>
                      {extra.payer || copy.payer} · {getFrequency(extra)}
                    </span>
                  </span>
                  <span className="mv-extraDetails">
                    <span className="mv-extraAmount">
                      {money(
                        extra.amount,
                        extra.currency || summary.currency,
                        locale,
                      )}
                    </span>
                    <span>
                      {copy.stability} · {getStability(extra)}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="mv-iconButton"
                    aria-label={`${copy.edit} ${extra.name}`}
                    onClick={() => onEdit(extra)}
                  >
                    <PencilSimple size={16} aria-hidden="true" />
                  </button>
                  {renderToggle(extra)}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </section>
  )
}
