# Control Financiero Personal

Aplicación web para registrar ingresos y egresos, ver el balance en tiempo real
y tener siempre un **Excel (.xlsx) sincronizado** con la base de datos.

![Dashboard](docs/dashboard.png)

## Qué hace

| Sección | Funciones |
|---|---|
| **Dashboard** | Ingresos y egresos totales, balance actual, saldo disponible (hasta hoy), ingresos y gastos del mes, ahorro del mes, % de ingresos gastado, aviso de positivo / equilibrio / números rojos, análisis inteligente, gráfico mensual, gastos del mes por categoría y últimos movimientos. |
| **Registrar** | Formulario con tipo, cantidad, categoría (cambia según el tipo), descripción, fecha y método de pago. Guardar, editar y eliminar (con confirmación). Atajo: tecla `N`. |
| **Historial** | Búsqueda por descripción, filtros por tipo, categoría y rango de fechas, orden por fecha o cantidad, totales del filtro y balance acumulado por fila. Editar y eliminar desde cada fila. |
| **Estadísticas** | Agrupa por día, semana, mes o año, con rango de fechas y atajos (30 días, 6 meses, este año, todo). Gráficos: ingresos frente a egresos, evolución del balance, distribución por categoría, comparación de gastos entre periodos (apilado por categoría, con variación %) y evolución del ahorro (importe y %). |
| **Excel** | Botón «Excel» / «Descargar Excel». El archivo se reescribe tras cada alta, edición o borrado. |
| **Diseño** | Adaptable a computadora y celular (en el celular la navegación pasa a una barra inferior), modo claro y oscuro, verde para ingresos y rojo para egresos. |

### Análisis inteligente (reglas)

- Ingresos > egresos → *«Tu situación financiera es positiva. Has gastado menos de lo que has ingresado»*.
- Ingresos = egresos → punto de equilibrio.
- Egresos > ingresos → *«Estás en números rojos. Tus egresos superan tus ingresos»*.
- Gasto del mes ≥ 80 % de los ingresos del mes → *«Cuidado: tus gastos representan el 85% de tus ingresos»*. Por encima del 100 % pasa a alerta roja.
- Categoría con más gasto del mes → *«Tu categoría con mayor gasto este mes es entretenimiento»*.
- Gasto excesivo en una categoría: concentra más del 40 % del gasto del mes, o se lleva más del 30 % de los ingresos del mes siendo al menos el 25 % del gasto. Se muestran como mucho dos.
- Gastos del mes por encima de los del mes anterior → aviso con el % de aumento.
- Si estás ahorrando: cuánto llevas ahorrado este mes y qué % de tus ingresos es.

Los umbrales están al principio de `app/finance.py`.

## Arquitectura

```
navegador (static/: HTML + CSS + JS + Chart.js)
        │  fetch /api/...
        ▼
FastAPI (app/main.py) ──► base de datos (SQLite local o PostgreSQL en la nube)
        │
        └─► tras cada cambio: app/excel.py lee la BD y reescribe data/finanzas.xlsx
```

- **La base de datos es la fuente de verdad.** Las cantidades se guardan en centavos (enteros), así que no hay errores de redondeo (0,10 + 0,20 − 0,30 = 0).
- **El Excel se reconstruye completo desde la BD** con cada alta, edición o borrado, y otra vez en cada descarga. No puede desincronizarse: si borras o editas un movimiento, los balances acumulados del Excel se recalculan.
- La escritura del Excel es atómica (archivo temporal y luego renombrado), así que un corte a medias nunca deja un `.xlsx` corrupto.
- `localStorage` solo guarda tu preferencia de tema (claro u oscuro). Ningún dato financiero vive en el navegador.

### Hojas del Excel

1. **Movimientos**: ID, Fecha, Tipo de movimiento, Categoría, Descripción, Método de pago, Ingreso, Egreso y Balance acumulado (en orden cronológico, como tabla de Excel con filtros).
2. **Resumen mensual**: ingresos, egresos, balance, % de ahorro, % de gasto y balance acumulado de cada mes, con una fila de TOTAL.
3. **Categorías**: gasto por categoría (total, nº de movimientos, %), ingresos por categoría y una matriz de gasto mensual por categoría.
4. **Dashboard**: indicadores, estado, las alertas del análisis y 4 gráficos nativos de Excel (ingresos vs egresos, balance acumulado, distribución de gastos y ahorro mensual) que leen las hojas 2 y 3.

## Instalación local

Necesitas Python 3.10 o superior.

```bash
cd finanzas
./run.sh                 # crea .venv, instala dependencias y arranca en http://localhost:8000
```

O a mano:

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Sin configuración, los datos se guardan en `finanzas/data/finanzas.db` (SQLite) y el Excel en `finanzas/data/finanzas.xlsx`. Ese archivo `.xlsx` es el que se mantiene actualizado: puedes abrirlo directamente o usar el botón de descarga. Ciérralo en Excel antes de registrar movimientos nuevos si trabajas en Windows, porque Windows bloquea los archivos abiertos.

Desde el celular en la misma red Wi-Fi: abre `http://IP-DE-TU-PC:8000`.

## Configuración (variables de entorno)

Copia `.env.example` a `.env` (`run.sh` lo lee) o define las variables en tu hosting:

| Variable | Para qué |
|---|---|
| `DATABASE_URL` | URL de PostgreSQL. Si está vacía se usa SQLite local. |
| `DATA_DIR` / `EXCEL_PATH` | Dónde se guardan la BD SQLite y el Excel. |
| `APP_USER` / `APP_PASSWORD` | Activa usuario y contraseña (HTTP Basic). **Obligatorio si la app está en internet.** |
| `CURRENCY` | Moneda (USD, EUR, COP, MXN, ARS, CLP, PEN…). Se usa en la app, las alertas y el Excel. |

## Base de datos en la nube (acceso desde varios dispositivos)

1. Crea una base PostgreSQL gratuita en **Supabase**, **Neon**, **Railway** o **Render**.
2. Copia su *connection string* (`postgresql://usuario:contraseña@host:5432/base`).
3. Ponla en `DATABASE_URL`. La tabla `movements` se crea sola al primer arranque.

Para Supabase usa la cadena del *Session pooler* si tu hosting no tiene IPv6.

### Publicar la app

Con el `Dockerfile` incluido, en cualquier servicio que ejecute contenedores (Render, Railway, Fly.io…):

```bash
docker build -t finanzas .
docker run -p 8000:8000 -v finanzas-data:/data \
  -e DATABASE_URL=postgresql://... -e APP_USER=yo -e APP_PASSWORD=... finanzas
```

- En el servicio, define `DATABASE_URL`, `APP_USER` y `APP_PASSWORD`. El servicio pone el puerto en `PORT` y la app lo respeta.
- Con PostgreSQL no hace falta disco persistente: el Excel se regenera desde la BD en cada descarga.
- Con SQLite en un servidor, monta un volumen en `/data`, o perderás los datos al redesplegar.

Después abre la URL pública desde la computadora o el celular. Todos los dispositivos ven los mismos datos. Al volver a la pestaña, la app recarga lo que haya cambiado desde otro dispositivo.

### Copias de seguridad

- El Excel descargado es una copia legible de todos tus movimientos.
- En SQLite basta con copiar `data/finanzas.db`. En PostgreSQL, tu proveedor hace copias automáticas, o puedes usar `pg_dump "$DATABASE_URL" > respaldo.sql`.

## API

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/movements?q=&type=&category=&from=&to=&sort=date\|amount&order=asc\|desc` | Lista filtrada con balance acumulado y totales |
| POST | `/api/movements` | Crear `{type, amount, category, description, date, method}` |
| GET / PUT / DELETE | `/api/movements/{id}` | Leer / editar / eliminar |
| GET | `/api/summary?today=YYYY-MM-DD` | Indicadores, alertas y resumen mensual |
| GET | `/api/stats?group=day\|week\|month\|year&from=&to=` | Series para los gráficos |
| GET | `/api/export.xlsx` | Descarga del Excel actualizado |
| GET | `/api/meta` | Categorías, métodos de pago y moneda |

La API valida los datos: la cantidad debe ser mayor que 0, la categoría tiene que corresponder al tipo y el método de pago tiene que estar en la lista.

## Pruebas

```bash
pip install -r requirements.txt
python -m pytest -q
```

Las pruebas comprueban:

- los cálculos (precisión decimal, estado positivo/equilibrio/negativo, % de gasto, ahorro, saldo disponible con movimientos futuros, agrupación por día/semana/mes/año);
- los mensajes de alerta;
- que crear, editar y eliminar recalcula los balances y el Excel;
- que el Excel coincide exactamente con la app en las 4 hojas, con 80 movimientos aleatorios;
- los filtros, la validación, que los datos persisten al reiniciar y la contraseña.
