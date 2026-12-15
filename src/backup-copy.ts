import { locales, type Locale } from './types'

const labels = {
  title: [
    'Backup and restore',
    'Respaldo y restauración',
    'Sauvegarde et restauration',
  ],
  create: ['Create backup', 'Crear respaldo', 'Créer une sauvegarde'],
  restore: ['Restore backup', 'Restaurar respaldo', 'Restaurer une sauvegarde'],
  file: [
    'IncomeWeave file (.incomeweave)',
    'Archivo de IncomeWeave (.incomeweave)',
    'Fichier IncomeWeave (.incomeweave)',
  ],
  choose: ['Choose a file', 'Elegir archivo', 'Choisir un fichier'],
  protect: [
    'Choose what to include. The encrypted file stays with you. Temporary payment simulations are excluded.',
    'Elige qué incluir. El archivo se cifra en tu dispositivo. Las simulaciones de atraso quedan fuera.',
    'Choisissez les éléments à inclure. Le fichier est chiffré sur votre appareil. Les simulations de retard sont exclues.',
  ],
  inspect: [
    'Open an encrypted backup on this device. You can review its contents before making any changes.',
    'Abre un respaldo cifrado en este dispositivo. Podrás revisar el contenido antes de hacer cambios.',
    'Ouvrez une sauvegarde chiffrée sur cet appareil. Vous pourrez en examiner le contenu avant de modifier vos données.',
  ],
  password: ['Password', 'Contraseña', 'Mot de passe'],
  repeat: [
    'Confirm password',
    'Confirmar contraseña',
    'Confirmer le mot de passe',
  ],
  hint: [
    'Use a long, unique password. IncomeWeave can’t recover it.',
    'Usa una contraseña larga y única. IncomeWeave no puede recuperarla.',
    'Choisissez un mot de passe long et unique. IncomeWeave ne peut pas le récupérer.',
  ],
  reveal: ['Show password', 'Mostrar contraseña', 'Afficher le mot de passe'],
  hide: ['Hide password', 'Ocultar contraseña', 'Masquer le mot de passe'],
  download: [
    'Download backup',
    'Descargar respaldo',
    'Télécharger la sauvegarde',
  ],
  open: ['Review file', 'Revisar archivo', 'Examiner le fichier'],
  encrypting: ['Encrypting…', 'Cifrando…', 'Chiffrement…'],
  reading: ['Checking file…', 'Validando archivo…', 'Vérification du fichier…'],
  absent: [
    'Select at least one item.',
    'Selecciona al menos un elemento.',
    'Sélectionnez au moins un élément.',
  ],
  fileRequired: [
    'Choose a backup file.',
    'Elige un archivo de respaldo.',
    'Choisissez un fichier de sauvegarde.',
  ],
  emptyPassword: [
    'Enter your password.',
    'Escribe la contraseña.',
    'Entrez le mot de passe.',
  ],
  mismatch: [
    'The passwords don’t match.',
    'Las contraseñas no coinciden.',
    'Les mots de passe ne correspondent pas.',
  ],
  wrong: [
    'Incorrect password or damaged file. Nothing changed.',
    'La contraseña es incorrecta o el archivo está dañado. Tus datos siguen intactos.',
    'Le mot de passe est incorrect ou le fichier est endommagé. Aucune donnée n’a été modifiée.',
  ],
  invalid: [
    'This backup is damaged or contains invalid data. Nothing changed.',
    'El respaldo está dañado o contiene datos inválidos. Tus datos siguen intactos.',
    'La sauvegarde est endommagée ou contient des données non valides. Aucune donnée n’a été modifiée.',
  ],
  app: [
    'This file isn’t an IncomeWeave backup. Nothing changed.',
    'Este archivo no es un respaldo de IncomeWeave. Tus datos siguen intactos.',
    'Ce fichier n’est pas une sauvegarde IncomeWeave. Aucune donnée n’a été modifiée.',
  ],
  version: [
    'This backup version isn’t supported. Nothing changed.',
    'La versión del respaldo no es compatible. Tus datos siguen intactos.',
    'Cette version de la sauvegarde n’est pas prise en charge. Aucune donnée n’a été modifiée.',
  ],
  unavailable: [
    'This browser can’t use encryption here. Open IncomeWeave over HTTPS or on localhost.',
    'El navegador no puede usar el cifrado aquí. Abre IncomeWeave por HTTPS o en localhost.',
    'Le chiffrement n’est pas disponible ici. Ouvrez IncomeWeave avec une connexion HTTPS ou sur localhost.',
  ],
  failed: [
    'Couldn’t create the backup. Your data is unchanged.',
    'No se pudo crear el respaldo. Tus datos siguen intactos.',
    'Impossible de créer la sauvegarde. Vos données sont intactes.',
  ],
  saved: [
    'Download started. Keep the password separate from the file.',
    'Comenzó la descarga. Guarda la contraseña por separado.',
    'Le téléchargement a commencé. Conservez le mot de passe séparément.',
  ],
  preview: [
    'Review before restoring',
    'Revisa antes de restaurar',
    'Vérifiez avant de restaurer',
  ],
  confirm: [
    'Confirm restore',
    'Confirmar restauración',
    'Confirmer la restauration',
  ],
  replace: [
    'Replaces current data',
    'Reemplaza datos actuales',
    'Remplace les données actuelles',
  ],
  details: [
    'Only selected items change in this tab. Each map includes resources and ideas and resets its payment simulation. Snapshots on this device stay intact.',
    'Solo cambia lo que elijas en esta pestaña. Cada mapa incluye recursos e ideas y reinicia su simulación de atraso. Los cortes del dispositivo se conservan.',
    'Seuls les éléments choisis changent dans cet onglet. Chaque carte inclut les ressources et les idées et réinitialise sa simulation. Les bilans sur l’appareil restent intacts.',
  ],
  restored: [
    'Restored in this tab. Your saved snapshots are unchanged.',
    'Restauración aplicada en esta pestaña. Los cortes del dispositivo siguen intactos.',
    'Données restaurées dans cet onglet. Les bilans enregistrés sur l’appareil sont intacts.',
  ],
  sources: ['Sources', 'Fuentes', 'Sources'],
  selectAll: ['Select all', 'Seleccionar todos', 'Tout sélectionner'],
  deselect: ['Deselect all', 'Desmarcar todos', 'Tout désélectionner'],
  reports: [
    'HTML and JSON reports are unencrypted. Use a password-protected backup to restore your work later.',
    'Los informes HTML y JSON no están cifrados. Para restaurar tu trabajo después, crea un respaldo con contraseña.',
    'Les rapports HTML et JSON ne sont pas chiffrés. Pour récupérer vos données plus tard, créez une sauvegarde protégée par mot de passe.',
  ],
  delay: [
    'What if I get paid late?',
    '¿Qué pasa si me pagan tarde?',
    'Et si on me payait en retard?',
  ],
  delayIntro: [
    'Check whether you can cover essential expenses before a payment arrives.',
    'Revisa si podrás cubrir tus gastos esenciales mientras llega un cobro.',
    'Voyez si vous pouvez couvrir vos dépenses essentielles en attendant un paiement.',
  ],
  delayLink: ['Late payments', 'Pagos atrasados', 'Retards de paiement'],
} satisfies Record<string, [string, string, string]>

export function backupCopy(l: Locale) {
  const i = locales.indexOf(l)
  return Object.fromEntries(
    Object.entries(labels).map(([key, value]) => [key, value[i]]),
  ) as Record<keyof typeof labels, string>
}
