# IncomeWeave

Herramienta gratuita de Yediel Cojuc. Muestra cuánto depende el ingreso mensual de cada fuente y pagador. Permite simular pérdidas y preparar un experimento de diversificación sin proyectar rendimientos.

Mapa · Simulación · Guía en escritorio · Guía en móvil · Ruta

## Usar la aplicación

La primera pantalla muestra datos ficticios. El botón **Ver cómo funciona** abre una guía de tres pasos con datos independientes. Al desactivar el sueldo, el ingreso del ejemplo baja de 40,000 a 10,000 y cubre el 50 % de los gastos esenciales. **Usar mis datos** abre un mapa vacío si el ejemplo inicial sigue intacto. Si ya hay trabajo en curso, vuelve a la vista anterior. También puedes abrir la guía desde Ayuda.

Los pagos semanales se multiplican por 52 y se dividen entre 12. Para pagos cada dos semanas se usan 26 al año y para dos pagos por mes se usan 24. Todos los cálculos monetarios usan enteros en unidades menores y redondean cada flujo mensual a la unidad menor más cercana. Los bonos y cobros únicos quedan fuera del total recurrente. La cobertura divide los ingresos activos entre los gastos esenciales. Sin gastos positivos, la cobertura queda sin definir.

El idioma sigue las preferencias del navegador y usa inglés canadiense si ninguna coincide. El idioma elegido se conserva en `incomeweave.language`. Los mapas, habilidades y rutas se mantienen en memoria. Cerrar o recargar borra la sesión. La exportación del mapa y la ruta genera un informe HTML imprimible o un JSON con códigos ISO y montos decimales sin separadores de miles.

### Pagos atrasados

**¿Qué pasa si me pagan tarde?** permite mover un solo cobro 15, 30 o 60 días naturales o elegir una fecha posterior. Parte del importe por cobro de la fuente elegida. Escribe el saldo disponible justo antes del primer movimiento, la fecha esperada del cobro y la fecha e importe de cada gasto esencial. Puedes añadir cobros adicionales, incluso de la misma fuente. Incluye solo movimientos que aún no estén reflejados en el saldo inicial.

El escenario a tiempo suma los movimientos registrados y esperados. El escenario con atraso cambia únicamente la fecha del cobro elegido. La vista de movimientos registrados excluye todo lo pendiente. Cada cálculo usa una sola moneda, sin deducir vencimientos o repeticiones de los promedios mensuales.

El saldo mínimo incluye la apertura y los cierres de cada día con movimientos. La primera semana con déficit comienza el lunes de la semana en que el saldo se vuelve negativo. La reserva adicional equivale al faltante máximo, o a cero si alcanza el saldo. Los cobros y gastos del mismo día se compensan al cierre. La simulación no mide faltantes entre horas del mismo día. El mapa y los cortes quedan intactos.

Flujo en escritorio · Flujo en móvil · Formulario de atraso

### Respaldo y restauración sin conexión

En **Exportar**, elige **Crear respaldo**. Selecciona los mapas por moneda, la ruta y los cortes que quieras conservar. El archivo `.incomeweave` no incluye las simulaciones temporales de atraso, preferencias ni contraseña. Los informes HTML y JSON se descargan sin cifrar y no permiten restaurar la sesión.

La versión 1 del archivo usa Web Crypto con AES-GCM de 256 bits, autenticación de la cabecera y una etiqueta de 128 bits. Cada archivo usa una sal aleatoria de 16 bytes, un vector de inicialización aleatorio de 12 bytes y PBKDF2-HMAC-SHA-256 con [600,000 iteraciones](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#pbkdf2). Usa una contraseña larga y única. Sin ella no hay recuperación.

**Restaurar respaldo** comprueba la aplicación, versión, integridad y estructura antes de mostrar la selección. Solo la confirmación aplica los cambios. Un mapa reemplaza el de su moneda y reinicia su simulación temporal. La ruta se reemplaza si la seleccionas. Un corte coincide por mes, moneda, tipo y origen de los datos. La restauración actúa en la pestaña abierta. Al recargar se vuelven a leer los cortes previamente guardados en el dispositivo. El archivo funciona sin red en la aplicación preparada, sobre HTTPS o localhost.

Crear respaldo · Confirmación en móvil

### Cortes mensuales

En el mapa, **Guardar corte mensual** permite elegir mes, año y tipo de ingreso. El corte observado incluye todas las fuentes recurrentes. La simulación incluye solo las activas. Al apagar una fuente se preselecciona la simulación. Los ejemplos quedan identificados aparte.

Cada corte conserva el total y el monto de la fuente principal en unidades menores para distinguir una caída de la principal de un aumento del resto. Registra también la participación del mayor pagador y la cobertura, si se conoce. Usa huellas SHA-256 para detectar cambios de fuente, gastos, fuentes apagadas o conversión. No guarda filas, nombres en claro ni cotizaciones. Las huellas permiten comparar datos y no equivalen a cifrado.

Los cortes son temporales salvo que marques **Conservar este corte en este dispositivo** para cada uno. Los cortes elegidos se guardan en `incomeweave.snapshots.v1` en este navegador. **Borrar cortes** elimina los registros temporales y locales sin cambiar el mapa, la ruta ni las preferencias. **Borrar datos** limpia los mapas, ideas y rutas por separado.

Elige dos cortes para comparar del mes anterior al posterior. Monedas distintas, datos de ejemplo frente a propios e ingresos observados frente a simulados se muestran sin calcular diferencias. Si cambia la fuente principal o hay empate, se evita atribuir el cambio a una sola fuente. **Exportar comparación** descarga las cifras y la explicación en JSON sin las huellas.

**Programar mi revisión** crea un archivo `.ics` con hora local editable, zona horaria visible, título neutro y alarma opcional. Puedes añadir un hito del plan a la descripción. Importa el archivo en el calendario que uses. Si editas o descartas el borrador, el evento importado conserva su contenido. El calendario gestiona los avisos.

Corte · Comparación en escritorio · Comparación en móvil · Revisión

El catálogo sin conexión procede de la [lista 1 de SIX](https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml), publicada el 17 de septiembre de 2026. Incluye los 155 códigos con unidad menor numérica y sin la marca `IsFund`. Cada moneda tiene su mapa. Las conversiones requieren tasa, fecha y origen explícitos. La app no consulta cotizaciones.

## Integración estática

La ruta predeterminada es `/herramientas/incomeweave/`. El directorio `dist/` contiene la aplicación estática. Para otra ruta, define `APP_BASE` con las barras inicial y final antes del build. Publica el contenido completo de `dist/` en esa ruta sobre HTTPS. El archivo `sw.js` debe servirse como JavaScript con revalidación y los manifiestos como `application/manifest+json`. El identificador, el alcance y la URL de inicio coinciden con la ruta del build en los tres idiomas.

Al abrir la app, volver a ella, recuperar conexión o mantenerla abierta, el navegador comprueba si hay una versión nueva. El aviso permite exportar la sesión antes de pulsar **Recargar**. La activación conserva las otras pestañas abiertas. La caché precarga solo los recursos estáticos de esta aplicación.

### Verificación local

Probado con Node.js 22.21.1 y npm 11.7.0.

```sh
npm ci
npx playwright install chromium webkit
npm run typecheck
npm run lint
npm test
npm run build
npm run qa
npm run preview
```

`npm run qa` levanta una vista previa local temporal y ejecuta las pruebas de sesión, accesibilidad, PWA, actualización, guía, cortes, calendario, atrasos y restauración. Las capturas quedan en `output/playwright/`. Para la prueba de actualización por HTTPS local se pueden definir `TEST_CERT` y `TEST_KEY` con rutas a un certificado de prueba y su clave.

## Ficha de integración

**IncomeWeave** · Yediel Cojuc · [Icono](public/mark.svg) · `/herramientas/incomeweave/mark.svg` · `/herramientas/incomeweave/`

| Idioma | Subtítulo | Descripción |
| --- | --- | --- |
| en-CA | Income streams map | See how much each payer contributes. Switch off a source to check which expenses you can still cover, then plan a 12-month experiment. |
| es-MX | Mapa de fuentes de ingresos | Identifica cuánto aporta cada pagador. Desactiva una fuente para ver qué gastos puedes cubrir y planea un experimento de 12 meses. |
| fr-CA | Carte des sources de revenus | Voyez la part de chaque payeur. Désactivez une source pour vérifier quelles dépenses vous pouvez encore couvrir, puis planifiez un essai sur 12 mois. |
