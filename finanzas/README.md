# Mis finanzas: widget de control financiero personal

Es un widget web compacto, con el estilo de una app bancaria, para registrar ingresos y egresos. Guarda cada movimiento en una **base de datos real** (PostgreSQL en la nube o SQLite) y mantiene un **archivo Excel sincronizado** que el servidor vuelve a generar desde la base de datos cada vez que guardas, editas o eliminas algo.

- **Widget**: una tarjeta compacta de 460 px que en el móvil ocupa toda la pantalla. Se puede instalar como app (PWA, «Añadir a pantalla de inicio») o incrustar en otra web con un `<iframe>`.
- **Modo claro y oscuro**, animaciones suaves, verde para ingresos y rojo para egresos.
- **Multidispositivo**: los datos viven en el servidor. Cada dispositivo comprueba cada 15 s y al volver a la pestaña si hubo cambios, y se actualiza solo.

## Funciones

| Sección | Qué hace |
|---|---|
| **Resumen** | Balance actual con su estado (positivo, equilibrio o números rojos), saldo disponible, ingresos y egresos totales, ingresos y gastos del mes, porcentaje de gastos sobre ingresos con barra de nivel, ahorro, alertas del análisis y últimos movimientos. |
| **Botón +** | Formulario con tipo, cantidad, categoría (cambia según el tipo), descripción, fecha y método de pago. Valida los datos en el navegador **y** en el servidor. |
| **Gráficos** | Ingresos frente a egresos, evolución del balance, gasto por categoría, comparación de gastos entre el último periodo y el anterior, y evolución del ahorro. Se pueden agrupar por **día, semana, mes o año** dentro de un rango de fechas. Cada gráfico tiene tooltip y una tabla «Ver datos». |
| **Historial** | Búsqueda por descripción, filtros por tipo, categoría y rango de fechas, orden por fecha o por cantidad, totales de lo filtrado y botones de editar y eliminar (con confirmación). |
| **Excel** | Estado de la sincronización, botón **Descargar Excel actualizado**, selector de moneda y código para incrustar el widget. |

### Análisis automático

Estas son las reglas que aplica (están en `shared/finance.js`, constante `THRESHOLDS`):

- Ingresos > egresos: «Tu situación financiera es positiva. Has gastado menos de lo que has ingresado».
- Ingresos = egresos: punto de equilibrio.
- Egresos > ingresos: «Estás en números rojos. Tus egresos superan tus ingresos».
- Gastos ≥ 80 % de los ingresos (en total y en el mes): «Cuidado: tus gastos representan el 85 % de tus ingresos».
- Categoría con mayor gasto del mes. Una categoría cuenta como gasto excesivo si pasa del 35 % del gasto del mes o del 30 % de los ingresos del mes.
- Gasto del mes mayor que el del mes anterior: avisa con el porcentaje de aumento.
- Ahorro: cuánto has ahorrado y qué porcentaje de tus ingresos representa.

**Saldo disponible** es el balance de los movimientos con fecha de hoy o anterior. Si registras un pago con fecha futura, cuenta en el balance pero no en el saldo disponible.

## El archivo Excel

En cada alta, edición o eliminación el servidor relee **todos** los movimientos de la base de datos y reescribe `data/finanzas.xlsx`. La escritura es atómica (archivo temporal y luego renombrado), así que nunca queda un archivo a medias. El botón de descarga genera el archivo en ese momento a partir de la base de datos, de modo que siempre coincide con lo que muestra la app.

| Hoja | Contenido |
|---|---|
| **Movimientos** | ID, Fecha, Tipo de movimiento, Categoría, Descripción, Método de pago, Ingreso, Egreso y Balance acumulado. El balance acumulado es una fórmula: `=I(n-1)+G(n)-H(n)`. |
| **Resumen mensual** | Ingresos, egresos, balance, % de ahorro, balance acumulado y número de movimientos de cada mes, con `SUMIFS` y `COUNTIFS` sobre *Movimientos*, más una fila de TOTAL. |
| **Categorías** | Gasto e ingreso por categoría (total, %, número de movimientos y mes actual) y una matriz de gasto por categoría y mes. |
| **Dashboard** | Indicadores con fórmulas (totales, mes actual con `TODAY()`, porcentajes y estado), el análisis financiero y **4 gráficos nativos de Excel** conectados a los rangos de las otras hojas. |

Todas las fórmulas incluyen su resultado ya calculado, así que el archivo se lee bien aunque el programa no recalcule. Si editas la hoja *Movimientos* directamente en Excel, los resúmenes y los gráficos se actualizan solos.

> El Excel es una **copia sincronizada** de la base de datos (la base de datos es la fuente de la verdad). Los cambios que hagas a mano en el archivo no se importan a la app, y el servidor los sobrescribe en el siguiente cambio.

## Puesta en marcha (local)

Necesitas Node.js **22.13 o posterior**.

```bash
cd finanzas
npm install
npm start            # http://localhost:3000
```

Sin configuración usa **SQLite** (`data/finanzas.db`, incluido en Node) y crea `data/finanzas.xlsx`. Los datos se conservan aunque cierres y vuelvas a abrir la app.

Para configurarlo, copia `.env.example` como `.env` y edítalo. Variables principales:

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Conexión PostgreSQL. Si está definida, se usa en lugar de SQLite. |
| `DATABASE_SSL` | `true` para SSL sin verificar el certificado (Supabase, Neon, Render). |
| `APP_PASSWORD` | Contraseña de acceso al widget. **Ponla siempre si el widget está en internet.** |
| `COOKIE_SAMESITE` | `None` si vas a incrustar el widget con contraseña en otro dominio (requiere HTTPS). |
| `EXCEL_FILE` | Ruta del Excel sincronizado (por defecto `data/finanzas.xlsx`). |
| `CURRENCY` | Moneda inicial (USD, EUR, MXN, COP, ARS…). También se cambia desde la app. |
| `TZ` | Zona horaria con la que el servidor calcula «hoy» y el mes actual en el Excel. |

## Base de datos en la nube (acceso desde varios dispositivos)

1. Crea una base de datos PostgreSQL gratuita en **Supabase**, **Neon**, **Railway** o **Render**.
   - *Supabase*: Project Settings → Database → Connection string (URI). Usa la del *pooler* en modo sesión.
   - *Neon*: Dashboard → Connection Details → copia la URL (ya incluye `sslmode=require`).
2. Define `DATABASE_URL=postgres://usuario:contraseña@host:5432/basededatos` y `DATABASE_SSL=true`.
3. Arranca la app. Las tablas `movements` y `settings` se crean solas la primera vez.

Las cantidades se guardan como **enteros en centavos**, así que no hay errores de redondeo, y cada cambio va dentro de una transacción.

## Publicarlo en internet

El widget es una sola aplicación Node (API y web juntas). Opciones:

- **Render / Railway**: crea un *Web Service* desde el repositorio con *Root directory* `finanzas`, build `npm install` y start `npm start`. Añade `DATABASE_URL`, `DATABASE_SSL=true` y `APP_PASSWORD`.
- **Docker**: `docker build -t finanzas finanzas && docker run -p 3000:3000 --env-file finanzas/.env finanzas`.
- **Tu propio servidor (SQLite)**: `npm start` detrás de un proxy HTTPS. Haz copia de seguridad de `data/`.

En los hostings con disco efímero, el Excel se regenera desde PostgreSQL al arrancar y en cada descarga, así que no se pierde nada.

### Usarlo como widget

- **Móvil**: abre la URL y elige «Añadir a pantalla de inicio» (Safari) o «Instalar app» (Chrome). Se abre a pantalla completa, como una app.
- **Incrustado en otra web**: pestaña *Excel* → «Usar como widget» → copia el código:

  ```html
  <iframe src="https://tu-dominio/?embed=1" style="width:420px;height:820px;border:0;border-radius:24px" title="Mis finanzas"></iframe>
  ```

## API REST

| Método y ruta | Descripción |
|---|---|
| `GET /api/movements` | Lista de movimientos (`cents` = cantidad en centavos). |
| `POST /api/movements` | Crea un movimiento: `{type, amount \| cents, category, description, date, method}`. |
| `PUT /api/movements/:id` | Edita un movimiento. |
| `DELETE /api/movements/:id` | Elimina un movimiento. |
| `GET /api/summary?today=YYYY-MM-DD` | Indicadores y alertas. |
| `GET /api/excel` | Descarga el Excel recién generado. |
| `GET /api/excel/status` | Estado de la sincronización del archivo. |
| `GET/PUT /api/settings` | Moneda. |

## Pruebas

```bash
npm test                                             # cálculos, API, Excel y acceso con contraseña (SQLite)
TEST_DATABASE_URL=postgres://... npm test            # además, el flujo completo contra PostgreSQL
```

Las pruebas comprueban los cálculos financieros. También verifican que crear, editar y eliminar un movimiento actualiza los balances y que el Excel guardado en disco coincide **fila por fila** con la base de datos (ID, fecha, tipo, categoría, descripción, ingreso, egreso y balance acumulado), con sus 4 hojas y 4 gráficos.

## Estructura

```
finanzas/
├── server/
│   ├── index.js        arranque
│   ├── app.js          API REST, sesión y sincronización del Excel
│   ├── db.js           PostgreSQL / SQLite
│   ├── excel.js        generación del libro (4 hojas con fórmulas)
│   └── xlsx-charts.js  gráficos nativos de Excel (DrawingML)
├── shared/finance.js   cálculos y análisis (los usan el servidor y el navegador)
├── public/             widget (HTML, CSS, JS, PWA)
└── test/               pruebas automáticas
```
