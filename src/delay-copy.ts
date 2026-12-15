import type { Locale } from './types'

type DelayCopy = {
  emptyTitle: string
  emptyBody: string
  addSource: string
  intro: string
  paymentToTest: string
  chooseSource: string
  paymentAmount: string
  paymentAmountHint: string
  expectedDate: string
  delayChoice: string
  delay15: string
  delay30: string
  delay60: string
  customDelay: string
  delayDate: string
  openingBalance: string
  openingHint: string
  essentialExpenses: string
  expenseHint: string
  addExpense: string
  expenseDate: string
  expenseAmount: string
  otherPayments: string
  addPayment: string
  paymentSource: string
  paymentDate: string
  paymentStatus: string
  expenseStatus: string
  expected: string
  recorded: string
  removeExpense: string
  removePayment: string
  simulate: string
  results: string
  openingBefore: string
  expectedOnTime: string
  delayed: string
  recordedOnly: string
  dueDate: string
  delayedDate: string
  firstDeficit: string
  noDeficit: string
  minimum: string
  reserve: string
  weekOf: string
  weekStartsMonday: string
  dailyClosing: string
  daysWithMovements: string
  day: string
  income: string
  expenses: string
  closingBalance: string
  noDays: string
  errorSource: string
  errorDue: string
  errorDelayDate: string
  errorOpening: string
  errorPaymentAmount: string
  errorExpenseDate: string
  errorExpenseAmount: string
  errorReceiptSource: string
  errorReceiptDate: string
  errorReceiptAmount: string
  errorInvalidDate: string
  errorInvalidAmount: string
}

const content: Record<Locale, DelayCopy> = {
  'en-CA': {
    emptyTitle: 'Add an income source first',
    emptyBody: 'Choose a payment from this currency map to test its timing.',
    addSource: 'Add an income source',
    intro:
      'Only dated payments and expenses count. Leave out any transactions already included in your opening balance.',
    paymentToTest: 'Payment to test',
    chooseSource: 'Choose a source',
    paymentAmount: 'Amount for this payment',
    paymentAmountHint:
      'Starts with the source’s amount per payment. Adjust it if this payment differs.',
    expectedDate: 'Expected payment date',
    delayChoice: 'If this payment is late',
    delay15: '15 days later',
    delay30: '30 days later',
    delay60: '60 days later',
    customDelay: 'Choose a later date',
    delayDate: 'Delayed payment date',
    openingBalance: 'Starting balance before the first movement',
    openingHint:
      'Enter the balance before any listed income or expense. Use a minus sign for a negative balance.',
    essentialExpenses: 'Essential expenses',
    expenseHint: 'Add at least one dated essential expense.',
    addExpense: 'Add expense',
    expenseDate: 'Expense date',
    expenseAmount: 'Expense amount',
    otherPayments: 'Other payments',
    addPayment: 'Add payment',
    paymentSource: 'Income source',
    paymentDate: 'Payment date',
    paymentStatus: 'Payment status',
    expenseStatus: 'Expense status',
    expected: 'Expected',
    recorded: 'Recorded',
    removeExpense: 'Remove expense',
    removePayment: 'Remove payment',
    simulate: 'Compare cash flow',
    results: 'Cash-flow comparison',
    openingBefore: 'Opening balance before the first movement',
    expectedOnTime: 'Expected, paid on time',
    delayed: 'Payment delayed',
    recordedOnly: 'Recorded entries only',
    dueDate: 'Due',
    delayedDate: 'Simulated date',
    firstDeficit: 'First week in deficit',
    noDeficit: 'No deficit',
    minimum: 'Lowest balance',
    reserve: 'Additional reserve to avoid a deficit',
    weekOf: 'Week of',
    weekStartsMonday: 'Weeks start on Monday',
    dailyClosing: 'Daily closing balances',
    daysWithMovements: 'Showing dates with cash movements',
    day: 'Day',
    income: 'Income',
    expenses: 'Essential expenses',
    closingBalance: 'Closing balance',
    noDays: 'No daily movements to show.',
    errorSource: 'Choose the payment source to test.',
    errorDue: 'Enter a valid expected payment date.',
    errorDelayDate: 'Choose a date after the expected payment date.',
    errorOpening:
      'Enter the starting balance in this currency’s number format.',
    errorPaymentAmount:
      'Enter a positive payment amount in this currency’s number format.',
    errorExpenseDate: 'Enter a valid date for this essential expense.',
    errorExpenseAmount:
      'Enter a positive expense amount in this currency’s number format.',
    errorReceiptSource: 'Choose a source for this payment.',
    errorReceiptDate: 'Enter a valid date for this payment.',
    errorReceiptAmount:
      'Enter a positive payment amount in this currency’s number format.',
    errorInvalidDate: 'Enter a valid calendar date.',
    errorInvalidAmount: 'Check the amount and its decimal format.',
  },
  'es-MX': {
    emptyTitle: 'Agrega primero una fuente de ingreso',
    emptyBody: 'Elige un cobro de este mapa por moneda para probar su fecha.',
    addSource: 'Agregar fuente de ingreso',
    intro:
      'Solo cuentan los cobros y gastos con fecha. Omite los movimientos que ya estén incluidos en tu saldo inicial.',
    paymentToTest: 'Cobro que quieres probar',
    chooseSource: 'Elige una fuente',
    paymentAmount: 'Monto de este cobro',
    paymentAmountHint: 'Ajusta el monto si este cobro es distinto.',
    expectedDate: 'Fecha esperada del cobro',
    delayChoice: 'Si este cobro se retrasa',
    delay15: '15 días después',
    delay30: '30 días después',
    delay60: '60 días después',
    customDelay: 'Elegir otra fecha posterior',
    delayDate: 'Fecha del cobro retrasado',
    openingBalance: 'Saldo inicial antes del primer movimiento',
    openingHint:
      'Ingresa el saldo antes de cualquier cobro o gasto de la lista. Usa el signo menos si el saldo es negativo.',
    essentialExpenses: 'Gastos esenciales',
    expenseHint: 'Agrega al menos un gasto esencial con fecha.',
    addExpense: 'Agregar gasto',
    expenseDate: 'Fecha del gasto',
    expenseAmount: 'Monto del gasto',
    otherPayments: 'Otros cobros',
    addPayment: 'Agregar cobro',
    paymentSource: 'Fuente de ingreso',
    paymentDate: 'Fecha del cobro',
    paymentStatus: 'Estado del cobro',
    expenseStatus: 'Estado del gasto',
    expected: 'Esperado',
    recorded: 'Registrado',
    removeExpense: 'Quitar gasto',
    removePayment: 'Quitar cobro',
    simulate: 'Comparar flujo de efectivo',
    results: 'Comparación de flujo de efectivo',
    openingBefore: 'Saldo inicial antes del primer movimiento',
    expectedOnTime: 'Cobro esperado a tiempo',
    delayed: 'Cobro retrasado',
    recordedOnly: 'Solo movimientos registrados',
    dueDate: 'Esperado',
    delayedDate: 'Fecha simulada',
    firstDeficit: 'Primera semana con déficit',
    noDeficit: 'Sin déficit',
    minimum: 'Saldo más bajo',
    reserve: 'Reserva adicional para evitar déficit',
    weekOf: 'Semana del',
    weekStartsMonday: 'Las semanas empiezan el lunes',
    dailyClosing: 'Saldos de cierre diarios',
    daysWithMovements: 'Se muestran las fechas con movimientos de efectivo',
    day: 'Día',
    income: 'Ingresos',
    expenses: 'Gastos esenciales',
    closingBalance: 'Saldo al cierre',
    noDays: 'No hay movimientos diarios para mostrar.',
    errorSource: 'Elige la fuente del cobro que quieres probar.',
    errorDue: 'Ingresa una fecha válida para el cobro esperado.',
    errorDelayDate: 'Elige una fecha posterior a la del cobro esperado.',
    errorOpening:
      'Ingresa el saldo inicial con el formato numérico de esta moneda.',
    errorPaymentAmount:
      'Ingresa un monto de cobro positivo con el formato numérico de esta moneda.',
    errorExpenseDate: 'Ingresa una fecha válida para este gasto esencial.',
    errorExpenseAmount:
      'Ingresa un monto de gasto positivo con el formato numérico de esta moneda.',
    errorReceiptSource: 'Elige una fuente para este cobro.',
    errorReceiptDate: 'Ingresa una fecha válida para este cobro.',
    errorReceiptAmount:
      'Ingresa un monto de cobro positivo con el formato numérico de esta moneda.',
    errorInvalidDate: 'Ingresa una fecha válida.',
    errorInvalidAmount: 'Revisa el monto y el formato decimal.',
  },
  'fr-CA': {
    emptyTitle: 'Ajoutez d’abord une source de revenus',
    emptyBody:
      'Choisissez un versement de cette carte de devise pour en simuler le délai.',
    addSource: 'Ajouter une source de revenus',
    intro:
      'Seuls les versements et dépenses datés sont pris en compte. Omettez les opérations déjà comprises dans votre solde initial.',
    paymentToTest: 'Versement à simuler',
    chooseSource: 'Choisir une source',
    paymentAmount: 'Montant de ce versement',
    paymentAmountHint: 'Ajustez le montant si ce versement est différent.',
    expectedDate: 'Date prévue du versement',
    delayChoice: 'Si ce versement est en retard',
    delay15: '15 jours plus tard',
    delay30: '30 jours plus tard',
    delay60: '60 jours plus tard',
    customDelay: 'Choisir une date ultérieure',
    delayDate: 'Date du versement retardé',
    openingBalance: 'Solde initial avant le premier mouvement',
    openingHint:
      'Saisissez le solde avant tout revenu ou toute dépense indiqués. Utilisez le signe moins pour un solde négatif.',
    essentialExpenses: 'Dépenses essentielles',
    expenseHint: 'Ajoutez au moins une dépense essentielle avec sa date.',
    addExpense: 'Ajouter une dépense',
    expenseDate: 'Date de la dépense',
    expenseAmount: 'Montant de la dépense',
    otherPayments: 'Autres versements',
    addPayment: 'Ajouter un versement',
    paymentSource: 'Source de revenus',
    paymentDate: 'Date du versement',
    paymentStatus: 'État du versement',
    expenseStatus: 'État de la dépense',
    expected: 'Prévu',
    recorded: 'Inscrit',
    removeExpense: 'Retirer la dépense',
    removePayment: 'Retirer le versement',
    simulate: 'Comparer les liquidités',
    results: 'Comparaison des liquidités',
    openingBefore: 'Solde initial avant le premier mouvement',
    expectedOnTime: 'Versement prévu à temps',
    delayed: 'Versement retardé',
    recordedOnly: 'Mouvements inscrits seulement',
    dueDate: 'Prévu',
    delayedDate: 'Date simulée',
    firstDeficit: 'Première semaine déficitaire',
    noDeficit: 'Aucun déficit',
    minimum: 'Solde le plus bas',
    reserve: 'Réserve supplémentaire pour éviter un déficit',
    weekOf: 'Semaine du',
    weekStartsMonday: 'Les semaines commencent le lundi',
    dailyClosing: 'Soldes de clôture quotidiens',
    daysWithMovements: 'Dates avec mouvements de trésorerie',
    day: 'Jour',
    income: 'Revenus',
    expenses: 'Dépenses essentielles',
    closingBalance: 'Solde de clôture',
    noDays: 'Aucun mouvement quotidien à afficher.',
    errorSource: 'Choisissez la source du versement à simuler.',
    errorDue: 'Saisissez une date prévue valide.',
    errorDelayDate: 'Choisissez une date après celle du versement prévu.',
    errorOpening:
      'Saisissez le solde initial au format numérique de cette devise.',
    errorPaymentAmount:
      'Saisissez un montant de versement positif au format numérique de cette devise.',
    errorExpenseDate:
      'Saisissez une date valide pour cette dépense essentielle.',
    errorExpenseAmount:
      'Saisissez un montant de dépense positif au format numérique de cette devise.',
    errorReceiptSource: 'Choisissez une source pour ce versement.',
    errorReceiptDate: 'Saisissez une date valide pour ce versement.',
    errorReceiptAmount:
      'Saisissez un montant de versement positif au format numérique de cette devise.',
    errorInvalidDate: 'Saisissez une date valide.',
    errorInvalidAmount: 'Vérifiez le montant et son format décimal.',
  },
}

export function delayCopy(locale: Locale): DelayCopy {
  return content[locale]
}
