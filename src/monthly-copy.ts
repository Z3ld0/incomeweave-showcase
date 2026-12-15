import { locales, type Locale } from './types'

const labels = {
  title: ['Monthly snapshots', 'Cortes mensuales', 'Bilans mensuels'],
  save: [
    'Save monthly snapshot',
    'Guardar corte mensual',
    'Enregistrer le bilan du mois',
  ],
  schedule: [
    'Schedule my review',
    'Programar mi revisión',
    'Planifier mon bilan mensuel',
  ],
  empty: [
    'Save this month’s figures. Add a second month to see what changed.',
    'Guarda las cifras de este mes. Agrega otro corte para ver qué cambió.',
    'Enregistrez les chiffres du mois. Ajoutez un deuxième bilan pour voir ce qui a changé.',
  ],
  one: [
    'Save another month to compare income and the share from your top payer.',
    'Guarda otro mes para comparar el ingreso y la dependencia de un mismo pagador.',
    'Ajoutez un autre mois pour comparer vos revenus et la part qui provient du principal payeur.',
  ],
  month: ['Month', 'Mes', 'Mois'],
  year: ['Year', 'Año', 'Année'],
  kind: ['Income basis', 'Tipo de ingreso', 'Revenus à inclure'],
  observed: ['Observed', 'Observado', 'Revenus observés'],
  scenario: ['What-if scenario', 'Escenario hipotético', 'Simulation'],
  basis: [
    'Includes all recurring sources, even those switched off in the simulation.',
    'Incluye todas las fuentes recurrentes, incluso las que apagaste en la simulación.',
    'Toutes les sources récurrentes sont incluses, même celles désactivées dans la simulation.',
  ],
  active: [
    'Only sources left on in the simulation count. This is a hypothetical result.',
    'Solo cuenta las fuentes recurrentes activas en la simulación. El resultado es hipotético.',
    'Seules les sources récurrentes actives dans la simulation comptent. Le résultat est hypothétique.',
  ],
  device: [
    'Keep this snapshot on this device',
    'Conservar este corte en este dispositivo',
    'Conserver ce bilan sur cet appareil',
  ],
  privacy: [
    'Leave unchecked to clear this snapshot when you close or reload the tab. It includes total income, the top amount, shares, coverage and comparison keys. Names are omitted.',
    'Si no marcas la casilla, el corte se borra al cerrar o recargar. Incluye el ingreso total, el monto de la fuente principal, porcentajes, cobertura y claves de comparación. Omite los nombres.',
    'Si vous décochez cette case, le bilan sera effacé à la fermeture ou au rechargement. Il contient le revenu total, le montant de la principale source, les pourcentages, la couverture et des clés de comparaison. Les noms sont exclus.',
  ],
  replace: ['Replace snapshot', 'Reemplazar corte', 'Remplacer le bilan'],
  existing: [
    'This will replace the snapshot for that month, currency and income basis.',
    'Vas a reemplazar el corte de ese mes, moneda y tipo de ingreso.',
    'Le bilan correspondant à ce mois, à cette devise et à ce type de revenus sera remplacé.',
  ],
  removing: [
    'This also deletes the previous copy on this device.',
    'También se borrará la copia anterior de este dispositivo.',
    'La copie précédente sera aussi effacée de cet appareil.',
  ],
  invalid: [
    'Choose a month and enter a four-digit year.',
    'Elige un mes y escribe el año con cuatro dígitos.',
    'Choisissez un mois et inscrivez l’année en quatre chiffres.',
  ],
  unavailable: [
    'Couldn’t read saved snapshots. You can still use this tab without saving to the device.',
    'No se pudieron leer los cortes guardados. Puedes usar esta pestaña sin guardarlos en el dispositivo.',
    'Impossible de lire les bilans enregistrés. Vous pouvez continuer sans les conserver sur cet appareil.',
  ],
  failed: [
    'Couldn’t save the snapshot. Try again or keep it in this tab only.',
    'No se pudo guardar el corte. Intenta de nuevo o guárdalo solo en esta pestaña.',
    'Impossible d’enregistrer le bilan. Réessayez ou gardez-le dans cet onglet seulement.',
  ],
  eraseFailed: [
    'Temporary snapshots were cleared. Couldn’t delete snapshots stored on this device. Try again.',
    'Se borraron los cortes temporales. No se pudieron borrar los del dispositivo. Intenta de nuevo.',
    'Les bilans temporaires ont été effacés. Impossible de supprimer ceux de cet appareil. Veuillez réessayer.',
  ],
  remove: ['Delete snapshots', 'Borrar cortes', 'Effacer les bilans'],
  confirm: [
    'Delete all snapshots in this tab and on this device? Your map, plan and settings will stay as they are.',
    '¿Borrar todos los cortes de esta pestaña y de este dispositivo? Se conservarán tu mapa, tu ruta y tus ajustes.',
    'Effacer tous les bilans de cet onglet et de cet appareil? Votre carte, votre plan et vos réglages resteront intacts.',
  ],
  saved: ['On this device', 'En este dispositivo', 'Sur cet appareil'],
  session: [
    'This tab only',
    'Solo en esta pestaña',
    'Dans cet onglet seulement',
  ],
  from: ['First snapshot', 'Primer corte', 'Premier bilan'],
  to: ['Second snapshot', 'Segundo corte', 'Deuxième bilan'],
  total: ['Monthly income', 'Ingreso mensual', 'Revenu mensuel'],
  source: [
    'Top source’s share',
    'Participación de la fuente principal',
    'Part de la principale source',
  ],
  payer: [
    'Top payer’s share',
    'Participación del mayor pagador',
    'Part du principal payeur',
  ],
  coverage: [
    'Essential expenses covered',
    'Cobertura de gastos esenciales',
    'Couverture des dépenses essentielles',
  ],
  leading: ['Top source', 'Fuente principal', 'Source principale'],
  rest: ['Other sources', 'Otras fuentes', 'Autres sources'],
  delta: ['Change', 'Cambio', 'Écart'],
  points: [
    'Changes in shares and coverage are in percentage points.',
    'Los cambios en participación y cobertura se expresan en puntos porcentuales.',
    'Les écarts de part et de couverture sont exprimés en points de pourcentage.',
  ],
  unit: ['pts', 'pts', 'pts'],
  undefined: ['Unavailable', 'Sin dato', 'Non disponible'],
  noExpenses: [
    'Enter essential expenses greater than zero to measure coverage.',
    'Ingresa gastos esenciales mayores a cero para medir la cobertura.',
    'Indiquez des dépenses essentielles supérieures à zéro pour calculer la couverture.',
  ],
  why: ['What changed?', '¿Qué cambió?', 'Qu’est-ce qui a changé?'],
  currency: [
    'Not comparable. The currencies differ. An explicit conversion is required.',
    'No comparable. Las monedas son distintas y se requiere una conversión explícita.',
    'Comparaison impossible. Les devises diffèrent et une conversion explicite est nécessaire.',
  ],
  kindMismatch: [
    'Not comparable. Observed income and hypothetical scenarios are kept separate.',
    'No comparable. Un corte usa ingresos observados y el otro es una simulación.',
    'Comparaison impossible. Un bilan présente des revenus observés et l’autre, une simulation.',
  ],
  sample: [
    'Not comparable. One snapshot includes sample data.',
    'No comparable. Uno de los cortes incluye datos de ejemplo.',
    'Comparaison impossible. Un des bilans contient des données fictives.',
  ],
  expenses: [
    'Essential expenses differ or are missing in one month. That affects coverage.',
    'Los gastos esenciales cambiaron o faltan en un mes. Eso afecta la cobertura.',
    'Les dépenses essentielles diffèrent ou manquent pour un mois. La couverture en dépend.',
  ],
  sources: [
    'The simulations switch off different sources. The assumptions differ.',
    'Las simulaciones apagan fuentes distintas. Cambiaron los supuestos.',
    'Les sources désactivées diffèrent d’une simulation à l’autre. Les hypothèses ont changé.',
  ],
  fx: [
    'The conversion assumptions differ. Exchange rates may affect the change.',
    'Cambiaron los supuestos de conversión. El tipo de cambio puede influir en el resultado.',
    'Les hypothèses de conversion diffèrent. Le taux de change peut expliquer une partie de l’écart.',
  ],
  zero: [
    'A month with no recurring income has no income shares. You can’t assess diversification for that month.',
    'Un mes sin ingreso recurrente no tiene porcentajes de participación. No se puede evaluar su diversificación.',
    'Sans revenu récurrent, on ne peut pas calculer les parts ni évaluer la diversification du mois.',
  ],
  changedLeader: [
    'The top source changed or there was a tie. The change can’t be traced to one source.',
    'Cambió la fuente principal o hubo un empate. No se puede atribuir el cambio a una sola fuente.',
    'La principale source a changé ou plusieurs sources sont à égalité. On ne peut pas attribuer l’écart à une seule source.',
  ],
  growth: [
    'Other sources grew, reducing the share of the top source.',
    'Creció el ingreso de las otras fuentes y bajó la participación de la principal.',
    'Les autres sources ont rapporté davantage. La part de la principale source a diminué.',
  ],
  decline: [
    'The top source’s share fell because it paid less. Other sources did not grow.',
    'La participación de la fuente principal bajó porque aportó menos. El resto de los ingresos no creció.',
    'La part de la principale source a diminué parce qu’elle a rapporté moins. Les autres revenus n’ont pas augmenté.',
  ],
  both: [
    'The top source paid less and the other sources grew. Both reduced its share.',
    'La fuente principal aportó menos y el resto creció. Ambos cambios redujeron su participación.',
    'La principale source a rapporté moins et les autres, davantage. Ces deux changements ont réduit sa part.',
  ],
  stable: [
    'The top source’s share stayed the same.',
    'La participación de la fuente principal se mantuvo igual.',
    'La part de la principale source est restée la même.',
  ],
  higher: [
    'A larger share of your income came from the top source.',
    'Aumentó la participación de la fuente principal.',
    'La principale source représente une plus grande part du revenu.',
  ],
  lower: [
    'Total income also fell.',
    'El ingreso total también bajó.',
    'Le revenu total a aussi baissé.',
  ],
  single: [
    'In the second month, all income comes from one payer.',
    'En el segundo corte, todo el ingreso depende de un solo pagador.',
    'Dans le deuxième bilan, tout le revenu provient d’un seul payeur.',
  ],
  next: [
    'Choose a step from your 12-month plan for your calendar.',
    'Elige una acción de tu ruta de 12 meses para añadirla al calendario.',
    'Choisissez une étape de votre plan sur 12 mois à ajouter au calendrier.',
  ],
  create: [
    'Create a 12-month plan',
    'Crear mi ruta de 12 meses',
    'Créer mon plan sur 12 mois',
  ],
  export: [
    'Export comparison',
    'Exportar comparación',
    'Exporter la comparaison',
  ],
} satisfies Record<string, [string, string, string]>

export function monthlyCopy(locale: Locale) {
  const i = locales.indexOf(locale)
  return Object.fromEntries(
    Object.entries(labels).map(([key, texts]) => [key, texts[i]]),
  ) as Record<keyof typeof labels, string>
}
