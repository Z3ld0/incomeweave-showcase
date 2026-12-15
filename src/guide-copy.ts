import type { Locale } from './types'

type GuideCopy = {
  open: string
  replay: string
  exit: string
  skip: string
  back: string
  restart: string
  use: string
  label: string
  sample: string
  step: string
  firstTitle: string
  firstBody: string
  firstNext: string
  secondTitle: string
  secondBody: string
  secondNext: string
  lastTitle: string
  lastBody: string
  assumption: string
  nextAction: string
  salary: string
  side: string
  lost: string
  remaining: string
  coverage: string
  gap: string
  expenses: string
  original: string
  after: string
  resetSource: string
  disableSource: string
  result: (amount: string, coverage: string, gap: string) => string
}

const CONTENT: Record<Locale, GuideCopy> = {
  'en-CA': {
    open: 'See how it works',
    replay: 'Replay the guide',
    exit: 'Exit',
    skip: 'Skip guide',
    back: 'Back',
    restart: 'Start over',
    use: 'Use my data',
    label: 'Interactive guide',
    sample: 'Fictional example',
    step: 'Step',
    firstTitle: 'Which source matters most?',
    firstBody:
      'Follow the widest band. The salary brings in 75% of the monthly income in this example.',
    firstNext: 'Simulate losing the salary',
    secondTitle: 'Turn off the salary',
    secondBody:
      'Use the switch beside Salary to see how much income is left for essentials.',
    secondNext: 'Read the result',
    lastTitle: 'Half the expenses are covered',
    lastBody:
      'The remaining income covers half the essential expenses. The shortfall is what you still need each month.',
    assumption:
      'This assumes essential expenses and other income stay unchanged. A simulation does not predict what will happen.',
    nextAction:
      'Add your actual income sources and expenses to test the impact of losing your main source.',
    salary: 'Salary',
    side: 'Other income',
    lost: 'Income removed',
    remaining: 'Income remaining',
    coverage: 'Expense coverage',
    gap: 'Still to cover',
    expenses: 'Essential expenses',
    original: 'Before',
    after: 'After',
    resetSource: 'Turn salary back on',
    disableSource: 'Turn salary off',
    result: (amount, coverage, gap) =>
      `You have ${amount} left. That covers ${coverage} of essential expenses, leaving a shortfall of ${gap}.`,
  },
  'es-MX': {
    open: 'Ver cómo funciona',
    replay: 'Volver a ver la guía',
    exit: 'Salir',
    skip: 'Omitir guía',
    back: 'Atrás',
    restart: 'Empezar de nuevo',
    use: 'Usar mis datos',
    label: 'Guía interactiva',
    sample: 'Ejemplo ficticio',
    step: 'Paso',
    firstTitle: '¿De qué ingreso dependes más?',
    firstBody:
      'Sigue la línea más ancha. En este ejemplo, el sueldo aporta el 75 % del ingreso mensual.',
    firstNext: 'Simular la pérdida del sueldo',
    secondTitle: 'Desactiva el sueldo',
    secondBody:
      'Apaga el interruptor junto a Sueldo para ver cuánto queda para los gastos esenciales.',
    secondNext: 'Interpretar el resultado',
    lastTitle: 'Alcanza para la mitad de los gastos',
    lastBody:
      'Sin el sueldo, los otros ingresos cubren el 50 % de los gastos esenciales. La brecha es lo que falta cada mes.',
    assumption:
      'Esta simulación supone que los gastos y los demás ingresos se mantienen. No predice lo que pasará.',
    nextAction:
      'Anota tus ingresos netos y gastos esenciales. Luego apaga tu fuente principal y revisa la brecha.',
    salary: 'Sueldo',
    side: 'Otros ingresos',
    lost: 'Ingreso que se pierde',
    remaining: 'Ingreso restante',
    coverage: 'Cobertura de gastos',
    gap: 'Pendiente por cubrir',
    expenses: 'Gastos esenciales',
    original: 'Antes',
    after: 'Después',
    resetSource: 'Volver a activar el sueldo',
    disableSource: 'Apagar el sueldo',
    result: (amount, coverage, gap) =>
      `Quedan ${amount}. Cubres el ${coverage} de tus gastos esenciales y faltan ${gap}.`,
  },
  'fr-CA': {
    open: 'Voir comment ça marche',
    replay: 'Revoir le guide',
    exit: 'Quitter',
    skip: 'Ignorer le guide',
    back: 'Retour',
    restart: 'Recommencer',
    use: 'Utiliser mes données',
    label: 'Guide interactif',
    sample: 'Exemple fictif',
    step: 'Étape',
    firstTitle: 'Quelle source pèse le plus?',
    firstBody:
      'Repérez la bande la plus large. Dans cet exemple, le salaire représente 75 % du revenu mensuel.',
    firstNext: 'Simuler la perte du salaire',
    secondTitle: 'Et si le salaire disparaissait?',
    secondBody:
      'Désactivez le salaire avec l’interrupteur pour voir ce qu’il reste pour les dépenses essentielles.',
    secondNext: 'Comprendre le résultat',
    lastTitle: 'La moitié des dépenses est couverte',
    lastBody:
      'Sans le salaire, les autres revenus couvrent 50 % des dépenses essentielles. Le manque à gagner correspond au montant qu’il reste à payer chaque mois.',
    assumption:
      'On suppose que les dépenses et les autres revenus restent les mêmes. Cette simulation ne prédit pas l’avenir.',
    nextAction:
      'Inscrivez vos revenus nets et vos dépenses essentielles. Désactivez ensuite votre principale source de revenus pour voir ce qu’il vous manquerait.',
    salary: 'Salaire',
    side: 'Autres revenus',
    lost: 'Revenu retiré',
    remaining: 'Revenu restant',
    coverage: 'Dépenses couvertes',
    gap: 'Montant à couvrir',
    expenses: 'Dépenses essentielles',
    original: 'Avant',
    after: 'Après',
    resetSource: 'Réactiver le salaire',
    disableSource: 'Désactiver le salaire',
    result: (amount, coverage, gap) =>
      `Il reste ${amount}. Vos dépenses essentielles sont couvertes à ${coverage} et il manque ${gap}.`,
  },
}

export function guideCopy(locale: Locale): GuideCopy {
  return CONTENT[locale]
}
