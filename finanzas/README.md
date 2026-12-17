# Control Financiero Personal

Aplicación web para registrar ingresos y egresos, ver tu balance en tiempo real y tener
siempre un **Excel actualizado** con todos tus movimientos.

- **Dashboard**: ingresos y egresos totales, balance actual, saldo disponible, ingresos y gastos del mes,
  porcentaje de gastos, ahorro del mes, alertas y gráficos.
- **Registro**: ingreso o egreso, cantidad, categoría, descripción, fecha y método de pago. Puedes guardar, editar y eliminar.
- **Historial**: búsqueda por descripción, filtros por tipo, categoría y rango de fechas, orden por fecha o cantidad.
- **Estadísticas**: ingresos frente a egresos, evolución del balance, gastos por categoría,
  comparación entre meses y evolución del ahorro, agrupados por día, semana, mes o año.
- **Excel sincronizado**: libro `.xlsx` con 4 hojas (Movimientos, Resumen mensual, Categorías, Dashboard),
  fórmulas reales y gráficos nativos de Excel. Se regenera desde la base de datos con cada cambio.
- **Importación** desde Excel: añade o reemplaza movimientos a partir de un `.xlsx` (por ejemplo, uno exportado y editado).
- Modo claro y oscuro, diseño adaptable a móvil y contraseña opcional.

## Agregar a la pantalla de inicio (app en el móvil)

La app es instalable (PWA): se abre a pantalla completa, con su icono y sin la barra del navegador.

- **iPhone / iPad (Safari)**: abre la URL de la app → botón *Compartir* (□↑) → **Agregar a inicio** → *Agregar*.
- **Android (Chrome)**: abre la URL → menú ⋮ → **Instalar app** (o *Agregar a pantalla principal*).
- **Ordenador (Chrome/Edge)**: icono de instalar en la barra de direcciones.

Al mantener pulsado el icono aparecen accesos directos: *Nuevo movimiento*, *Movimientos* y *Descargar Excel*
(en Android y escritorio).

Notas:
- La instalación completa requiere **HTTPS** (cualquier hosting como Render o Railway lo da). En `localhost` también funciona.
- En iPhone, la app instalada guarda su sesión aparte de Safari: la primera vez pedirá la contraseña otra vez.
- Tus datos nunca se guardan en el móvil: siempre se leen de la base de datos, así que ves lo mismo en todos tus dispositivos.
  Sin conexión, la interfaz abre, pero no carga ni guarda movimientos hasta que vuelva la red.

## Arquitectura

```
Navegador (public/)  ──HTTP/JSON──►  Servidor Node.js + Express (src/server.js)
                                        │
                                        ├── Base de datos  (src/db.js)
                                        │     · PostgreSQL en la nube si hay DATABASE_URL
                                        │     · SQLite (data/finanzas.db) si no la hay
                                        │
                                        └── Excel  (src/excel.js + src/xlsxCharts.js)
                                              · data/finanzas.xlsx, reescrito tras cada cambio
                                              · GET /api/excel lo genera al momento para descargarlo
```

La **base de datos es la fuente de verdad**. Cada vez que creas, editas, eliminas o importas un
movimiento, el servidor guarda el cambio, reconstruye el Excel a partir de los datos y espera a que
el archivo esté escrito antes de responder. El indicador "Excel sincronizado · hh:mm" de la app
muestra la hora de la última actualización. El botón *Descargar Excel actualizado* genera el libro
en ese momento desde la base de datos, así que siempre coincide con lo que ves en la app, desde
cualquier dispositivo.

Las cantidades se guardan en **centavos enteros**, por lo que las sumas son exactas.

## Requisitos

- Node.js **22.13 o superior** (incluye SQLite integrado: no hay que instalar ninguna base de datos para empezar).

## Puesta en marcha (local)

```bash
cd finanzas
npm install
npm start
```

Abre <http://localhost:3000>. Los datos se guardan en `finanzas/data/finanzas.db` y el Excel en
`finanzas/data/finanzas.xlsx`. Siguen ahí aunque cierres y vuelvas a abrir la aplicación.

Desde el móvil, en la misma red Wi-Fi, abre `http://IP-DE-TU-ORDENADOR:3000`.
Define `APP_PASSWORD` si otras personas comparten esa red.

### Configuración

Copia `.env.example` como `.env` y ajusta lo que necesites:

| Variable | Para qué sirve |
|---|---|
| `DATABASE_URL` | Cadena de conexión PostgreSQL. Si está vacía, se usa SQLite local. |
| `APP_PASSWORD` | Activa el inicio de sesión. **Obligatoria si la app es accesible desde internet.** |
| `SESSION_SECRET` | Opcional, firma la cookie de sesión. |
| `DATA_DIR` | Carpeta de `finanzas.db` y `finanzas.xlsx` (por defecto `./data`). |
| `CURRENCY` | Moneda inicial. También se puede cambiar en la sección Excel de la app. |
| `TZ` | Zona horaria del servidor, usada para el "mes actual" del Excel guardado en disco. |
| `PORT` | Puerto HTTP (por defecto 3000). |

## Base de datos en la nube (acceso desde varios dispositivos)

Para tener los mismos datos en el ordenador y en el móvil desde cualquier lugar, usa PostgreSQL
gestionado (hay planes gratuitos) y publica la app en un hosting de Node.js.

1. **Crea la base de datos**:
   - **Neon** (<https://neon.tech>): crea un proyecto y copia la *connection string*.
   - **Supabase** (<https://supabase.com>): *Project Settings → Database → Connection string → URI*.
   - También sirven Railway, Render PostgreSQL o cualquier PostgreSQL 12+.
2. Pon esa cadena en `DATABASE_URL` (con `?sslmode=require` en los proveedores en la nube).
   Las tablas `movements` y `settings` se crean solas la primera vez que arranca la app.
3. **Publica la app** (Render, Railway, Fly.io o un VPS):
   - Comando de instalación: `npm install`. Comando de inicio: `npm start`. Carpeta raíz: `finanzas`.
   - Variables: `DATABASE_URL`, `APP_PASSWORD` (y, si quieres, `SESSION_SECRET`, `CURRENCY`, `TZ`).
   - También hay un `Dockerfile`: `docker build -t finanzas . && docker run -p 3000:3000 --env-file .env -v finanzas-data:/data finanzas`.
4. Abre la URL pública en cualquier dispositivo e inicia sesión con tu contraseña.

Con PostgreSQL, los datos no dependen del disco del servidor. El archivo `data/finanzas.xlsx` se
sigue actualizando en el servidor, pero en hostings con disco efímero puede perderse al reiniciar.
No pasa nada: la descarga siempre se genera desde la base de datos.

> **Copias de seguridad**: descarga el Excel de vez en cuando. Con *Importar → Reemplazar todo*
> puedes restaurar los datos a partir de ese archivo.

## El libro de Excel

| Hoja | Contenido |
|---|---|
| **Movimientos** | ID, Fecha, Tipo de movimiento, Categoría, Descripción, Método de pago, Ingreso, Egreso, Balance acumulado (fórmula `=I anterior + Ingreso − Egreso`). Con filtros y encabezado fijo. |
| **Resumen mensual** | Por mes: ingresos y egresos (`SUMIFS` sobre Movimientos), balance, % de ahorro, balance acumulado, nº de movimientos y fila de totales. |
| **Categorías** | Gasto total, % del gasto (con barra de datos), gasto del mes actual, nº de movimientos y gasto promedio por categoría, más un bloque igual para ingresos. |
| **Dashboard** | Indicadores con fórmulas (totales, balance, saldo, mes actual, % de gastos, ahorro, estado, mayor gasto), alertas del análisis y 4 gráficos nativos: ingresos frente a egresos, evolución del balance, gasto por categoría y % de ahorro. |

Las fórmulas se guardan con su resultado ya calculado, así que el archivo muestra las cifras al
abrirlo (también en Google Sheets, LibreOffice o Numbers) y Excel las recalcula si editas algo.
Los gráficos apuntan a rangos de celdas y se redibujan con los datos.

Para **importar**, el archivo necesita una hoja con las columnas de *Movimientos* (Fecha, Tipo de
movimiento, Categoría, Descripción, Método de pago, Ingreso, Egreso). La columna ID se ignora
(la base de datos asigna IDs nuevos). Si alguna fila es inválida no se importa nada, y la app indica
qué filas fallaron.

## Análisis y alertas

| Situación | Mensaje |
|---|---|
| Ingresos > egresos | "Tu situación financiera es positiva. Has gastado menos de lo que has ingresado…", con el ahorro y su % |
| Ingresos = egresos | Punto de equilibrio |
| Egresos > ingresos | "Estás en números rojos. Tus egresos superan tus ingresos en …" |
| Gastos ≥ 80 % de los ingresos | "Cuidado: tus gastos representan el 85% de tus ingresos." (total y del mes) |
| Ahorro del mes | Cuánto llevas ahorrado y qué % de tus ingresos del mes representa |
| Categoría principal | "Tu categoría con mayor gasto este mes es entretenimiento (…)" |
| Gasto excesivo en una categoría | Concentra ≥ 40 % del gasto del mes o consume ≥ 30 % de los ingresos del mes |
| Gastos en aumento | Los gastos del mes ya superan los del mes anterior, con el % de aumento |

Los umbrales están en `src/analysis.js` (`THRESHOLDS`) y puedes ajustarlos.

## Pruebas

```bash
npm test                                                    # con SQLite
TEST_DATABASE_URL=postgres://usuario@host:5432/bd npm test  # mismas pruebas con PostgreSQL (borra las tablas de esa BD)
```

Las pruebas cubren:
- los cálculos financieros (estados, porcentajes, ahorro, series por día, semana, mes y año, cambio de año);
- la validación de los datos;
- la API de principio a fin: crear, editar y eliminar recalculan los balances, y el `.xlsx` en disco
  y el descargado contienen exactamente los movimientos y totales de la base de datos;
- los filtros y el orden del historial;
- la importación (añadir y reemplazar);
- el inicio de sesión.

## API

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/movements?q&type&category&from&to&sort=date\|amount&order=asc\|desc` | Historial filtrado y sus totales |
| POST | `/api/movements` | Crear `{type, amount, category, description, payment_method, date}` |
| PUT | `/api/movements/:id` | Editar |
| DELETE | `/api/movements/:id` | Eliminar |
| GET | `/api/summary?today&granularity=day\|week\|month\|year&from&to` | Indicadores, alertas y series |
| GET | `/api/excel` | Descargar el Excel actualizado |
| GET | `/api/excel/status` | Última sincronización del archivo |
| POST | `/api/import?mode=append\|replace` | Importar un `.xlsx` (cuerpo binario) |
| GET/PUT | `/api/settings` | Moneda |
| POST | `/api/login`, `/api/logout` | Sesión (si `APP_PASSWORD` está definida) |
