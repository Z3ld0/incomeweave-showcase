import { locales, type Locale } from './types'

const words = {
  subtitle: [
    'Income streams map',
    'Mapa de fuentes de ingresos',
    'Carte des sources de revenus',
  ],
  map: ['Map', 'Mapa', 'Carte'],
  explore: ['Explore', 'Explorar', 'Explorer'],
  plan: ['12-month plan', 'Ruta de 12 meses', 'Plan sur 12 mois'],
  lang: ['Language', 'Idioma', 'Langue'],
  currency: ['Currency', 'Moneda', 'Devise'],
  search: [
    'Search by name or code',
    'Busca por nombre o código',
    'Rechercher un nom ou un code',
  ],
  others: ['All currencies', 'Todas las monedas', 'Toutes les devises'],
  noMatches: ['No matches', 'Sin coincidencias', 'Aucun résultat'],
  help: ['Help', 'Ayuda', 'Aide'],
  install: [
    'Install IncomeWeave',
    'Instalar IncomeWeave',
    'Installer IncomeWeave',
  ],
  installed: [
    'You’re using the installed app.',
    'Estás usando la aplicación instalada.',
    'Vous utilisez l’application installée.',
  ],
  ios: [
    'On iPhone, open this page in Safari. Tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add.',
    'En iPhone, abre esta página en Safari. Toca Compartir y luego Agregar a pantalla de inicio. Si aparece Abrir como app web, actívalo y toca Agregar.',
    'Sur iPhone, ouvrez cette page dans Safari. Touchez Partager, puis Sur l’écran d’accueil. Si l’option Ouvrir comme app web s’affiche, activez-la et touchez Ajouter.',
  ],
  android: [
    'On Android or desktop, choose Install app in the browser menu if available. The install button opens the browser prompt when supported.',
    'En Android o computadora, busca Instalar aplicación en el menú del navegador. Si está disponible, el botón de instalación abre la confirmación del navegador.',
    'Sur Android ou sur un ordinateur, cherchez Installer l’application dans le menu du navigateur. Si le navigateur le permet, le bouton d’installation ouvre la demande de confirmation.',
  ],
  offline: [
    'Ready offline',
    'Disponible sin conexión',
    'Accès hors ligne activé',
  ],
  offlineWait: [
    'Preparing offline access',
    'Preparando acceso sin conexión',
    'Préparation de l’accès hors ligne',
  ],
  onlineOnly: [
    'Offline access unavailable',
    'Acceso sin conexión no disponible',
    'Accès hors ligne indisponible',
  ],
  update: [
    'An update is ready',
    'Hay una actualización disponible',
    'Une mise à jour est prête',
  ],
  reload: ['Reload', 'Recargar', 'Recharger'],
  later: ['Later', 'Más tarde', 'Plus tard'],
  reloadNote: [
    'Before reloading, use Export to back up your maps, plan and snapshots. Payment simulations are temporary.',
    'Antes de recargar, usa Exportar para respaldar tus mapas, ruta y cortes. Las simulaciones de atraso son temporales.',
    'Avant de recharger la page, utilisez Exporter pour sauvegarder vos cartes, votre plan et vos bilans. Les simulations de retard sont temporaires.',
  ],
  retry: [
    'Couldn’t update. Reconnect and try again.',
    'No se pudo actualizar. Revisa tu conexión e inténtalo de nuevo.',
    'La mise à jour a échoué. Vérifiez votre connexion et réessayez.',
  ],
  demo: ['Sample data', 'Datos de ejemplo', 'Données fictives'],
  loadDemo: ['Load example', 'Cargar ejemplo', 'Charger l’exemple'],
  clear: ['Clear data', 'Borrar datos', 'Effacer les données'],
  start: ['Start fresh', 'Empezar de cero', 'Partir de zéro'],
  clearNote: [
    'Permanently delete all maps, ideas and plans from this session? Delete snapshots separately under Monthly snapshots.',
    '¿Borrar definitivamente los mapas, ideas y rutas de esta sesión? Los cortes se borran por separado en Cortes mensuales.',
    'Effacer définitivement les cartes, les idées et les plans de cette session? Les bilans se suppriment séparément dans Bilans mensuels.',
  ],
  demoNote: [
    'Replace your session with fictional data? Export first to keep a copy.',
    '¿Reemplazar la sesión con datos ficticios? Exporta antes si quieres una copia.',
    'Remplacer les données de la session par des données fictives? Exportez vos données pour en conserver une copie.',
  ],
  add: ['Add source', 'Añadir fuente', 'Ajouter une source'],
  edit: ['Edit source', 'Editar fuente', 'Modifier la source'],
  remove: ['Delete source', 'Eliminar fuente', 'Supprimer la source'],
  deleteNote: [
    'Delete this source from the map?',
    '¿Eliminar esta fuente del mapa?',
    'Supprimer cette source de la carte?',
  ],
  save: ['Save', 'Guardar', 'Enregistrer'],
  cancel: ['Cancel', 'Cancelar', 'Annuler'],
  close: ['Close', 'Cerrar', 'Fermer'],
  name: ['Source name', 'Nombre de la fuente', 'Nom de la source'],
  category: ['Category', 'Categoría', 'Catégorie'],
  payer: ['Payer or group', 'Pagador o grupo', 'Payeur ou groupe'],
  groupTip: [
    'Use the same name for payments from one client.',
    'Usa el mismo nombre para los pagos de un mismo cliente.',
    'Donnez le même nom aux paiements d’un même client.',
  ],
  net: ['Net amount', 'Monto neto', 'Montant net'],
  frequency: ['Frequency', 'Frecuencia', 'Fréquence'],
  stability: [
    'Estimated stability',
    'Estabilidad estimada',
    'Stabilité estimée',
  ],
  hours: ['Hours per week', 'Horas por semana', 'Heures par semaine'],
  positive: [
    'Enter a positive amount in this format',
    'Ingresa un monto positivo con este formato',
    'Entrez un montant positif dans ce format',
  ],
  invalid: [
    'Check the fields and number format.',
    'Revisa los campos y el formato de los números.',
    'Vérifiez les champs et le format des nombres.',
  ],
  essentials: [
    'Monthly essentials',
    'Gastos esenciales al mes',
    'Dépenses essentielles par mois',
  ],
  optional: [
    'Leave blank to remove the estimate.',
    'Deja el campo vacío para quitar la estimación.',
    'Laissez le champ vide pour retirer l’estimation.',
  ],
  privacy: [
    'Privacy and local storage',
    'Privacidad y guardado local',
    'Confidentialité et stockage local',
  ],
  privateNote: [
    'Free, no account or tracking. Closing or reloading clears this session. This browser keeps your language and only the snapshots you choose to save on this device. Delete them under Monthly snapshots. Downloaded files and calendar events are separate copies.',
    'Gratis, sin registro ni rastreo. Al cerrar o recargar se borra la sesión. El navegador conserva tu idioma y solo los cortes que eliges guardar en este dispositivo. Puedes borrarlos en Cortes mensuales. Los archivos descargados y eventos del calendario son copias independientes.',
    'Outil gratuit, sans compte ni suivi. La session disparaît à la fermeture ou au rechargement. Le navigateur conserve votre langue et les bilans que vous choisissez de garder sur cet appareil. Vous pouvez les effacer dans Bilans mensuels. Les fichiers téléchargés et les événements du calendrier sont des copies distinctes.',
  ],
  how: ['How to read the map', 'Cómo leer el mapa', 'Lire la carte'],
  math: [
    'Switch off a source to simulate losing it. Each band shows its share of monthly net income. Weekly payments count 52 times a year, every two weeks 26, twice a month 24. We round each monthly amount to the currency’s smallest unit. Bonuses and one-time payments stay separate.',
    'Apaga una fuente para simular su pérdida. El ancho indica su proporción del ingreso neto mensual. Contamos 52 pagos semanales, 26 cada dos semanas o 24 quincenales al año. Redondeamos cada equivalente mensual a la unidad mínima de la moneda. Los bonos y pagos únicos van aparte.',
    'Désactivez une source pour simuler sa perte. La largeur de chaque bande indique sa part du revenu mensuel net. On compte 52 versements hebdomadaires, 26 aux deux semaines ou 24 à raison de deux par mois. On arrondit chaque montant mensuel à la plus petite unité de la devise. Les primes et les versements uniques sont traités à part.',
  ],
  math2: [
    'Coverage compares active income with essential expenses. Each currency has its own map. Estimates of stability don’t change the amounts.',
    'La cobertura compara ingresos activos con gastos esenciales. Cada moneda tiene su mapa. La estabilidad estimada no cambia los montos.',
    'La couverture correspond au rapport entre les revenus actifs et les dépenses essentielles. Chaque devise a sa carte. La stabilité estimée ne modifie pas les montants.',
  ],
  by: [
    'Created by Yediel Cojuc',
    'Creada por Yediel Cojuc',
    'Créée par Yediel Cojuc',
  ],
  change: ['Change currency', 'Cambiar moneda', 'Changer de devise'],
  newMap: [
    'Start a separate map',
    'Iniciar otro mapa',
    'Créer une autre carte',
  ],
  currencyNote: [
    'Keep the current map and start an empty one, or convert its sources, expenses and plan at a rate you provide. Conversion replaces this map and rounds each amount.',
    'Conserva este mapa y abre uno vacío, o convierte las fuentes, gastos y ruta con un tipo de cambio que tú indiques. La conversión sustituye este mapa y redondea cada monto.',
    'Conservez cette carte et ouvrez-en une vide, ou convertissez les sources, les dépenses et le plan au taux de votre choix. La conversion remplace cette carte et arrondit chaque montant.',
  ],
  convert: ['Convert map', 'Convertir mapa', 'Convertir la carte'],
  rate: ['Exchange rate', 'Tipo de cambio', 'Taux de change'],
  date: ['Rate date', 'Fecha del tipo de cambio', 'Date du taux'],
  origin: ['Rate source', 'Origen del tipo de cambio', 'Source du taux'],
  history: ['Conversions', 'Conversiones', 'Conversions'],
  export: ['Export', 'Exportar', 'Exporter'],
  exportNote: [
    'Download all currency maps and the current plan. Amounts include ISO codes. Keep this file private.',
    'Descarga todos los mapas por moneda y la ruta actual. Los montos incluyen códigos ISO. Guarda el archivo en privado.',
    'Téléchargez toutes les cartes par devise et le plan en cours. Les montants comprennent les codes ISO. Gardez ce fichier confidentiel.',
  ],
  printable: [
    'Printable report',
    'Informe para imprimir',
    'Rapport à imprimer',
  ],
  data: ['Structured data', 'Datos estructurados', 'Données structurées'],
  monthly: ['Monthly equivalent', 'Equivalente mensual', 'Équivalent mensuel'],
  current: ['Active income', 'Ingreso activo', 'Revenus actifs'],
  total: ['Original income', 'Ingreso original', 'Revenu initial'],
  lost: ['Income lost', 'Ingreso perdido', 'Perte de revenu'],
  share: ['Original share', 'Proporción original', 'Part initiale'],
  currentShare: ['Active share', 'Proporción activa', 'Part actuelle'],
  coverage: ['Coverage', 'Cobertura', 'Couverture'],
  gap: ['Shortfall', 'Brecha', 'Manque à gagner'],
  active: ['Active', 'Activa', 'Active'],
  off: ['Off', 'Apagada', 'Désactivée'],
  extras: [
    'Bonuses and one-time income',
    'Bonos e ingresos únicos',
    'Primes et revenus ponctuels',
  ],
  resources: ['Your resources', 'Tus recursos', 'Vos ressources'],
  skills: ['Skills', 'Habilidades', 'Compétences'],
  capital: ['Available capital', 'Capital disponible', 'Capital disponible'],
  assumptions: [
    'Edit assumptions',
    'Editar supuestos',
    'Modifier les hypothèses',
  ],
  cost: ['Start-up cost', 'Costo inicial', 'Coût de démarrage'],
  weeks: ['Weeks to test', 'Semanas de prueba', 'Durée de l’essai en semaines'],
  difficulty: ['Difficulty', 'Dificultad', 'Difficulté'],
  risk: ['Risk', 'Riesgo', 'Risque'],
  scale: ['Growth potential', 'Escalabilidad', 'Potentiel de croissance'],
  missing: ['Missing', 'Por completar', 'À compléter'],
  incompatible: ['Exceeds', 'Supera', 'Dépassement'],
  ready: [
    'Fits your resources',
    'Compatible con tus recursos',
    'Ressources suffisantes',
  ],
  ideas: [
    'Explore income ideas',
    'Explora ideas de ingresos',
    'Explorer des pistes de revenus',
  ],
  ideasNote: [
    'Compare editable assumptions with your resources. Ideas stay off the map and don’t guarantee income.',
    'Compara supuestos editables con tus recursos. Las ideas no se suman al mapa ni garantizan ingresos.',
    'Comparez les hypothèses à vos ressources. Les pistes ne figurent pas sur la carte et ne garantissent aucun revenu.',
  ],
  choose: ['Build my plan', 'Crear mi ruta', 'Créer mon plan'],
  chosen: ['View plan', 'Ver ruta', 'Voir le plan'],
  replace: [
    'Replace current plan',
    'Reemplazar ruta actual',
    'Remplacer le plan actuel',
  ],
  replaceNote: [
    'This replaces the current experiment for all currencies.',
    'Esto reemplaza el experimento actual en todas las monedas.',
    'Ce choix remplacera l’essai en cours pour toutes les devises.',
  ],
  schedule: ['Weekly schedule', 'Horario semanal', 'Horaire hebdomadaire'],
  cap: [
    'Total spending limit',
    'Tope de gasto total',
    'Plafond de dépenses total',
  ],
  noPlan: [
    'Choose one idea to test',
    'Elige una idea para probar',
    'Choisissez une piste à explorer',
  ],
  planNote: [
    'Set your resources and choose one experiment. You’ll get monthly milestones and criteria for moving forward.',
    'Indica tus recursos y elige un experimento. Tendrás hitos mensuales y criterios para avanzar.',
    'Précisez vos ressources et choisissez un essai. Vous obtiendrez des étapes mensuelles et des critères pour passer à la suite.',
  ],
  planTerms: [
    'Keep the same experiment until you decide to stop or replace it. If a criterion isn’t met, revise the test before moving on.',
    'Mantén un solo experimento hasta detenerlo o cambiarlo. Si no cumples un criterio, ajusta la prueba antes de avanzar.',
    'Poursuivez un seul essai à la fois. Si un critère n’est pas rempli, ajustez l’essai avant de passer à la suite.',
  ],
  month: ['Month', 'Mes', 'Mois'],
  milestone: ['Milestone', 'Hito', 'Étape'],
  criterion: ['Continue when', 'Avanza cuando', 'Passez à la suite si'],
  checkCap: [
    'The limit must cover the start-up cost and stay within available capital.',
    'El tope debe cubrir el costo inicial sin exceder el capital disponible.',
    'Le plafond doit couvrir les frais de démarrage sans dépasser le capital disponible.',
  ],
} as const

export function copy(locale: Locale) {
  const i = locales.indexOf(locale)
  return Object.fromEntries(
    Object.entries(words).map(([k, v]) => [k, v[i]]),
  ) as Record<keyof typeof words, string>
}
export type Copy = ReturnType<typeof copy>
export function choose<T>(locale: Locale, en: T, es: T, fr: T) {
  return locale === 'es-MX' ? es : locale === 'fr-CA' ? fr : en
}
export function names(locale: Locale) {
  return {
    categories: choose(
      locale,
      [
        'Employment',
        'Services',
        'Side business',
        'Digital products',
        'Affiliate marketing',
        'Rental',
        'Investments and dividends',
      ],
      [
        'Empleo',
        'Servicios',
        'Negocio secundario',
        'Productos digitales',
        'Afiliación',
        'Alquiler',
        'Inversión y dividendos',
      ],
      [
        'Emploi',
        'Services',
        'Activité complémentaire',
        'Produits numériques',
        'Marketing d’affiliation',
        'Location',
        'Placements et dividendes',
      ],
    ),
    frequency: choose(
      locale,
      [
        'Weekly',
        'Every two weeks',
        'Twice a month',
        'Monthly',
        'Quarterly',
        'Yearly',
        'Bonus',
        'One-time',
      ],
      [
        'Semanal',
        'Cada dos semanas',
        'Dos veces al mes',
        'Mensual',
        'Trimestral',
        'Anual',
        'Bono',
        'Pago único',
      ],
      [
        'Chaque semaine',
        'Aux deux semaines',
        'Deux fois par mois',
        'Chaque mois',
        'Chaque trimestre',
        'Chaque année',
        'Prime',
        'Versement unique',
      ],
    ),
    levels: choose(
      locale,
      ['Low', 'Medium', 'High'],
      ['Baja', 'Media', 'Alta'],
      ['Faible', 'Moyenne', 'Élevée'],
    ),
    demo: choose(
      locale,
      ['Salary', 'Freelance design', 'Digital templates', 'Rental income'],
      ['Sueldo', 'Diseño freelance', 'Plantillas digitales', 'Alquiler'],
      ['Salaire', 'Design à la pige', 'Modèles numériques', 'Revenu locatif'],
    ),
  }
}
export function browserLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const match = locales.find(
      (l) => l.slice(0, 2) === language.toLowerCase().split('-')[0],
    )
    if (match) return match
  }
  return 'en-CA'
}
