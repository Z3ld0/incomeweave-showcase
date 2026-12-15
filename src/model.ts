import { convert, assess } from './engine'
import { digits } from './money'
import { choose, names } from './i18n'
import type { Locale, Source, Needs, Quote, Resources } from './types'

export type Idea = Needs & {
  kind: number
  difficulty: number
  risk: number
  scale: number
  weeks: number
}
export type Plan = {
  idea: Idea
  currency: string
  cap: bigint
  schedule: string
}
export type Scenario = {
  currency: string
  sources: Source[]
  essentials: bigint | null
  resources: Resources
  ideas: Idea[]
  history: Quote[]
}

export function empty(currency: string): Scenario {
  return {
    currency,
    sources: [],
    essentials: null,
    resources: { skills: '', hours: null, capital: null },
    ideas: [],
    history: [],
  }
}
export function hasData(s: Scenario) {
  const r = s.resources
  return (
    s.sources.length > 0 ||
    s.essentials !== null ||
    !!r.skills ||
    r.hours !== null ||
    r.capital !== null ||
    !!s.ideas.length ||
    !!s.history.length
  )
}
export function example(currency: string): Scenario {
  const unit = 10n ** BigInt(digits(currency))
  const scale = currency === 'MXN' ? 5n : 1n
  return {
    ...empty(currency),
    sources: [0, 1, 3, 5].map((kind, i) => ({
      id: 'demo-' + i,
      name: '',
      payer: ['Orbe', 'Studio Noma', 'Forma', 'Loft 24'][i],
      currency,
      kind,
      amount: [4320n, 1840n, 1200n, 640n][i] * unit * scale,
      frequency: 'monthly' as const,
      enabled: true,
      hours: [36, 8, 4, 2][i],
      stability: i === 0 || i === 3 ? 'high' : 'medium',
    })),
    essentials: 3200n * scale * unit,
  }
}
export function localizedSources(s: Scenario, locale: Locale) {
  const labels = names(locale).demo
  return s.sources.map((source) =>
    source.name
      ? source
      : { ...source, name: labels[Number(source.id.split('-')[1])] },
  )
}
export function convertIdea(idea: Idea, quote: Quote) {
  return { ...idea, capital: convert(idea.capital, quote) }
}
export function converted(s: Scenario, q: Quote): Scenario {
  const change = (v: bigint | null) => (v === null ? null : convert(v, q))
  return {
    ...s,
    currency: q.to,
    history: [...s.history, q],
    essentials: change(s.essentials),
    sources: s.sources.map((a) => ({
      ...a,
      currency: q.to,
      amount: convert(a.amount, q),
    })),
    ideas: suggested(s).map((a) => convertIdea(a, q)),
    resources: { ...s.resources, capital: change(s.resources.capital) },
  }
}
export const skillNames = (l: Locale) =>
  choose(
    l,
    ['Communication', 'Design', 'Sales', 'Writing', 'Organization', 'Analysis'],
    [
      'Comunicación',
      'Diseño',
      'Ventas',
      'Redacción',
      'Organización',
      'Análisis',
    ],
    [
      'Communication',
      'Design',
      'Vente',
      'Rédaction',
      'Organisation',
      'Analyse',
    ],
  )
export function suggested(s: Scenario): Idea[] {
  // Illustrative, editable inputs in the selected unit. A blank profile never implies eligibility.
  const ideas = [
    [0, 3, 0, 2, 1, 0, 1],
    [1, 5, 0, 2, 1, 1, 1],
    [2, 8, 100, 4, 2, 2, 1],
    [1, 4, 25, 3, 1, 1, 2],
    [3, 4, 0, 4, 1, 1, 2],
    [4, 3, 50, 3, 1, 2, 1],
    [5, 2, 0, 4, 2, 2, 1],
  ]
  return ideas.map(
    ([skill, hours, cost, weeks, difficulty, risk, scale], kind) =>
      s.ideas.find((a) => a.kind === kind) ?? {
        kind,
        skills: String(skill),
        capital: BigInt(cost) * 10n ** BigInt(digits(s.currency)),
        hours,
        weeks,
        difficulty,
        risk,
        scale,
      },
  )
}
export function fit(resources: Resources, idea: Idea) {
  const result = assess(resources, idea)
  return {
    ...result,
    ok: !result.missing.length && !result.incompatible.length,
  }
}
export const experiments = (l: Locale) =>
  choose(
    l,
    [
      'Ask a different employer about a part-time role and compare schedules.',
      'Offer a small design project with a fixed scope to a new client.',
      'Test a pre-order for a made-to-order item before buying supplies.',
      'Show a sample template to potential users and collect feedback.',
      'Draft a comparison with an affiliate disclosure and test reader interest.',
      'Check permissions and ask about demand for an unused space.',
      'Use a paper portfolio to study fees, risk and dividend cuts. Invest nothing.',
    ],
    [
      'Consulta una vacante de medio tiempo con otro empleador y compara horarios.',
      'Ofrece un proyecto de diseño acotado a un cliente nuevo.',
      'Prueba una preventa por encargo antes de comprar materiales.',
      'Muestra una plantilla de prueba a posibles usuarios y pide comentarios.',
      'Redacta una comparativa, declara la afiliación y mide el interés de los lectores.',
      'Revisa permisos y sondea la demanda de un espacio que no uses.',
      'Simula una cartera para estudiar comisiones, riesgos y recortes de dividendos sin invertir dinero.',
    ],
    [
      'Renseignez-vous sur un poste à temps partiel chez un autre employeur et comparez les horaires.',
      'Proposez un mandat de design bien défini à un nouveau client.',
      'Testez la demande avec des précommandes avant d’acheter le matériel.',
      'Présentez un modèle à des utilisateurs potentiels et recueillez leurs commentaires.',
      'Rédigez un comparatif, indiquez vos liens d’affiliation et mesurez l’intérêt du lectorat.',
      'Vérifiez les autorisations requises et sondez la demande pour un espace inutilisé.',
      'Simulez un portefeuille pour étudier les frais, les risques et les baisses de dividendes sans investir.',
    ],
  )
export function milestones(l: Locale, idea: Idea) {
  const action = experiments(l)[idea.kind]
  return choose(
    l,
    [
      [action, 'You have a testable question and a written spending limit.'],
      [
        'Reserve time for the trial.',
        'The time fits your schedule without displacing paid work.',
      ],
      [
        'List the costs, constraints and permissions.',
        'You have checked the requirements and can stay under budget.',
      ],
      [
        'Start the trial and log your observations.',
        'You can document what happened without assuming a return.',
      ],
      [
        'Compare the evidence with your initial question.',
        'You can identify a gap or a signal worth investigating.',
      ],
      [
        'Adjust one assumption and repeat the test.',
        'You can explain how the change affected the result.',
      ],
      [
        'Review time spent and out-of-pocket costs.',
        'The trial stays within your time and spending limits.',
      ],
      [
        'Check reliance on a single payer or platform.',
        'You know which dependency this idea could reduce or create.',
      ],
      [
        'Test what happens if the main contact is unavailable.',
        'You have recorded the effect and an alternative.',
      ],
      [
        'Document the steps you can repeat.',
        'The process fits the time available.',
      ],
      [
        'Compare the test with your actual income map.',
        'You have kept projections separate from money received.',
      ],
      [
        'Decide whether to continue, revise or stop.',
        'Your decision accounts for costs, time and evidence.',
      ],
    ],
    [
      [action, 'Definiste una pregunta verificable y un tope de gasto.'],
      [
        'Aparta tiempo para la prueba.',
        'El horario no desplaza trabajo pagado.',
      ],
      [
        'Anota costos, restricciones y permisos.',
        'Verificaste los requisitos y el gasto cabe en tu presupuesto.',
      ],
      [
        'Inicia la prueba y registra tus observaciones.',
        'Puedes documentar lo ocurrido sin suponer rendimientos.',
      ],
      [
        'Contrasta los resultados con tu pregunta inicial.',
        'Identificaste una carencia o señal que vale la pena investigar.',
      ],
      [
        'Ajusta un supuesto y repite la prueba.',
        'Puedes explicar el efecto del cambio.',
      ],
      [
        'Revisa horas y gastos acumulados.',
        'Sigues dentro de los límites de tiempo y gasto.',
      ],
      [
        'Revisa la dependencia de un solo pagador o plataforma.',
        'Sabes qué dependencia podría reducir o crear la idea.',
      ],
      [
        'Simula que el contacto principal no está disponible.',
        'Registraste el efecto y una alternativa.',
      ],
      [
        'Documenta los pasos que puedes repetir.',
        'El proceso cabe en tu horario.',
      ],
      [
        'Compara la prueba con tu mapa real.',
        'Separaste las proyecciones de los cobros recibidos.',
      ],
      [
        'Decide si seguir, ajustar o parar.',
        'Tu decisión toma en cuenta costo, tiempo y evidencia.',
      ],
    ],
    [
      [
        action,
        'Vous avez formulé une question précise et fixé un plafond de dépenses.',
      ],
      [
        'Réservez du temps pour l’essai.',
        'L’horaire ne nuit pas à votre travail rémunéré.',
      ],
      [
        'Relevez les coûts, les contraintes et les autorisations requises.',
        'Vous avez vérifié les conditions et pouvez respecter le budget.',
      ],
      [
        'Lancez l’essai et notez vos observations.',
        'Vous pouvez décrire les résultats sans présumer d’un rendement.',
      ],
      [
        'Comparez les résultats à votre question de départ.',
        'Vous avez relevé une lacune ou une piste à examiner.',
      ],
      [
        'Modifiez une hypothèse et reprenez l’essai.',
        'Vous pouvez expliquer l’effet du changement.',
      ],
      [
        'Faites le bilan des heures et des dépenses.',
        'Vous respectez toujours les limites de temps et de dépenses.',
      ],
      [
        'Examinez la dépendance à un payeur ou à une plateforme.',
        'Vous savez quelle dépendance cette piste pourrait réduire ou créer.',
      ],
      [
        'Simulez l’absence de votre contact principal.',
        'Vous avez noté les effets et une solution de rechange.',
      ],
      [
        'Consignez les étapes reproductibles.',
        'La démarche s’insère dans votre horaire.',
      ],
      [
        'Comparez l’essai à votre carte de revenus réels.',
        'Vous avez distingué les prévisions des sommes reçues.',
      ],
      [
        'Décidez de poursuivre, d’ajuster ou d’arrêter l’essai.',
        'Votre décision tient compte du coût, du temps et des résultats.',
      ],
    ],
  )
}
