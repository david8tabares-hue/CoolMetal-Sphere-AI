"""Genera el libro Excel a partir de la base de datos.

Se llama después de cada alta, edición o borrado: el archivo en disco
(config.EXCEL_PATH) siempre refleja exactamente los datos almacenados.
La escritura es atómica (archivo temporal + os.replace) para no dejar
nunca un .xlsx corrupto si el proceso se interrumpe.
"""
from __future__ import annotations

import os
import tempfile
import threading
from datetime import date, datetime
from pathlib import Path

from openpyxl import Workbook
from openpyxl.chart import BarChart, LineChart, PieChart, Reference
from openpyxl.chart.label import DataLabelList
from openpyxl.formatting.rule import CellIsRule, DataBarRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.table import Table, TableStyleInfo

from . import config, db, finance

_lock = threading.Lock()

GREEN, RED, BLUE, GREY = "16A34A", "DC2626", "2563EB", "64748B"
HEAD_FILL = PatternFill("solid", fgColor="0F172A")
HEAD_FONT = Font(bold=True, color="FFFFFF")
TITLE_FONT = Font(bold=True, size=16, color="0F172A")
THIN = Side(style="thin", color="E2E8F0")
BOX = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)


def money_fmt() -> str:
    sym = config.CURRENCY_SYMBOL.replace('"', "")
    return f'"{sym}"#,##0.00;[Red]-"{sym}"#,##0.00'


PCT_FMT = '0.0"%"'


def _header(ws, row: int, headers: list[str]):
    for i, h in enumerate(headers, 1):
        c = ws.cell(row=row, column=i, value=h)
        c.fill, c.font, c.alignment = HEAD_FILL, HEAD_FONT, Alignment(horizontal="center", vertical="center")


def _widths(ws, widths: list[int]):
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = w


def _table(ws, name: str, ref: str, style="TableStyleMedium2"):
    t = Table(displayName=name, ref=ref)
    t.tableStyleInfo = TableStyleInfo(name=style, showRowStripes=True)
    ws.add_table(t)


def build_workbook(movs: list[dict], today: date | None = None) -> Workbook:
    today = today or date.today()
    mf = money_fmt()
    rows = finance.with_running_balance(movs)
    months = finance.monthly_summary(movs)
    cats = finance.category_breakdown(movs, "egreso")
    cats_inc = finance.category_breakdown(movs, "ingreso")
    summ = finance.summary(movs, today)
    k = summ["kpis"]

    wb = Workbook()

    # ---------------------------------------------------------------- Hoja 1
    ws = wb.active
    ws.title = "Movimientos"
    heads = ["ID", "Fecha", "Tipo de movimiento", "Categoría", "Descripción",
             "Método de pago", "Ingreso", "Egreso", "Balance acumulado"]
    _header(ws, 1, heads)
    for r, m in enumerate(rows, 2):
        ws.cell(r, 1, m["id"])
        ws.cell(r, 2, date.fromisoformat(m["date"]) if isinstance(m["date"], str) else m["date"]).number_format = "dd/mm/yyyy"
        ws.cell(r, 3, m["type"].capitalize())
        ws.cell(r, 4, m["category"])
        ws.cell(r, 5, m.get("description") or "")
        ws.cell(r, 6, m["method"])
        for col, key, color in ((7, "ingreso", GREEN), (8, "egreso", RED), (9, "balance", None)):
            c = ws.cell(r, col, m[key] if (key == "balance" or m[key]) else None)
            c.number_format = mf
            if color and m[key]:
                c.font = Font(color=color)
    last = max(len(rows) + 1, 2)
    if rows:
        _table(ws, "TablaMovimientos", f"A1:I{last}")
        ws.conditional_formatting.add(f"I2:I{last}", CellIsRule(operator="lessThan", formula=["0"], font=Font(color=RED, bold=True)))
    ws.freeze_panes = "A2"
    _widths(ws, [7, 12, 18, 26, 40, 16, 15, 15, 19])

    # ---------------------------------------------------------------- Hoja 2
    ws2 = wb.create_sheet("Resumen mensual")
    _header(ws2, 1, ["Mes", "Clave", "Ingresos", "Egresos", "Balance", "% Ahorro", "% Gasto", "Balance acumulado"])
    for r, m in enumerate(months, 2):
        vals = [m["label"], m["month"], m["ingresos"], m["egresos"], m["balance"],
                m["ahorro_pct"], m["gasto_pct"], m["balance_acumulado"]]
        for col, v in enumerate(vals, 1):
            c = ws2.cell(r, col, v)
            if col in (3, 4, 5, 8):
                c.number_format = mf
            if col in (6, 7):
                c.number_format = PCT_FMT
        ws2.cell(r, 3).font = Font(color=GREEN)
        ws2.cell(r, 4).font = Font(color=RED)
    mlast = len(months) + 1
    if months:
        _table(ws2, "TablaResumenMensual", f"A1:H{mlast}")
        ws2.conditional_formatting.add(f"E2:E{mlast}", CellIsRule(operator="lessThan", formula=["0"], font=Font(color=RED, bold=True)))
        ws2.conditional_formatting.add(f"E2:E{mlast}", CellIsRule(operator="greaterThan", formula=["0"], font=Font(color=GREEN, bold=True)))
        tr = mlast + 1
        ws2.cell(tr, 1, "TOTAL").font = Font(bold=True)
        for col, v in ((3, k["ingresos_totales"]), (4, k["egresos_totales"]), (5, k["balance"])):
            c = ws2.cell(tr, col, v)
            c.number_format, c.font = mf, Font(bold=True)
        c = ws2.cell(tr, 6, finance.pct(int(round(k["balance"] * 100)), int(round(k["ingresos_totales"] * 100))))
        c.number_format, c.font = PCT_FMT, Font(bold=True)
        c = ws2.cell(tr, 7, k["gasto_pct"])
        c.number_format, c.font = PCT_FMT, Font(bold=True)
    ws2.freeze_panes = "A2"
    _widths(ws2, [18, 10, 15, 15, 15, 11, 11, 19])

    # ---------------------------------------------------------------- Hoja 3
    ws3 = wb.create_sheet("Categorías")
    ws3["A1"] = "Gastos por categoría"
    ws3["A1"].font = Font(bold=True, size=13)
    _header(ws3, 2, ["Categoría", "Total gastado", "Nº movimientos", "% del gasto total"])
    for r, c in enumerate(cats, 3):
        ws3.cell(r, 1, c["category"])
        ws3.cell(r, 2, c["total"]).number_format = mf
        ws3.cell(r, 3, c["count"])
        ws3.cell(r, 4, c["pct"]).number_format = PCT_FMT
    clast = len(cats) + 2
    if cats:
        _table(ws3, "TablaGastosCategoria", f"A2:D{clast}", "TableStyleMedium3")
        ws3.conditional_formatting.add(f"B3:B{clast}", DataBarRule(start_type="num", start_value=0, end_type="max", color="F87171"))

    r0 = clast + 3
    ws3.cell(r0 - 1, 1, "Ingresos por categoría").font = Font(bold=True, size=13)
    _header(ws3, r0, ["Categoría", "Total ingresado", "Nº movimientos", "% del ingreso total"])
    for i, c in enumerate(cats_inc, r0 + 1):
        ws3.cell(i, 1, c["category"])
        ws3.cell(i, 2, c["total"]).number_format = mf
        ws3.cell(i, 3, c["count"])
        ws3.cell(i, 4, c["pct"]).number_format = PCT_FMT
    ilast = r0 + len(cats_inc)
    if cats_inc:
        _table(ws3, "TablaIngresosCategoria", f"A{r0}:D{ilast}", "TableStyleMedium7")
        ws3.conditional_formatting.add(f"B{r0 + 1}:B{ilast}", DataBarRule(start_type="num", start_value=0, end_type="max", color="4ADE80"))

    # Matriz mes x categoría de gasto.
    r1 = ilast + 3
    ws3.cell(r1 - 1, 1, "Gasto mensual por categoría").font = Font(bold=True, size=13)
    cat_names = [c for c in db.EXPENSE_CATEGORIES]
    _header(ws3, r1, ["Mes"] + cat_names + ["Total"])
    for i, m in enumerate(months, r1 + 1):
        per = {c["category"]: c["total"] for c in finance.category_breakdown(movs, "egreso", m["month"])}
        ws3.cell(i, 1, m["label"])
        for j, cn in enumerate(cat_names, 2):
            cell = ws3.cell(i, j, per.get(cn, 0))
            cell.number_format = mf
        ws3.cell(i, len(cat_names) + 2, m["egresos"]).number_format = mf
        ws3.cell(i, len(cat_names) + 2).font = Font(bold=True)
    _widths(ws3, [26, 16, 16, 18] + [16] * (len(cat_names) - 2))

    # ---------------------------------------------------------------- Hoja 4
    wd = wb.create_sheet("Dashboard")
    wd.sheet_view.showGridLines = False
    wd["A1"] = "Dashboard financiero"
    wd["A1"].font = TITLE_FONT
    wd["A2"] = f"Actualizado: {datetime.now().strftime('%d/%m/%Y %H:%M')} · {k['num_movimientos']} movimientos · Moneda: {config.CURRENCY}"
    wd["A2"].font = Font(color=GREY, italic=True)

    estado = {"positivo": ("BALANCE POSITIVO", GREEN), "equilibrio": ("PUNTO DE EQUILIBRIO", "D97706"),
              "negativo": ("NÚMEROS ROJOS", RED)}[k["estado"]]
    kpis = [
        ("Ingresos totales", k["ingresos_totales"], mf, GREEN),
        ("Egresos totales", k["egresos_totales"], mf, RED),
        ("Balance actual", k["balance"], mf, GREEN if k["balance"] >= 0 else RED),
        ("Saldo disponible (a hoy)", k["saldo_disponible"], mf, GREEN if k["saldo_disponible"] >= 0 else RED),
        (f"Ingresos del mes ({k['mes_label']})", k["ingresos_mes"], mf, GREEN),
        (f"Egresos del mes ({k['mes_label']})", k["egresos_mes"], mf, RED),
        ("Ahorro del mes", k["ahorro_mes"], mf, GREEN if k["ahorro_mes"] >= 0 else RED),
        ("% de ingresos gastado (total)", k["gasto_pct"], PCT_FMT, BLUE),
        ("% de ingresos gastado (mes)", k["gasto_pct_mes"], PCT_FMT, BLUE),
        ("% de ahorro (mes)", k["ahorro_pct_mes"], PCT_FMT, BLUE),
        ("Estado", estado[0], None, estado[1]),
    ]
    _header(wd, 4, ["Indicador", "Valor"])
    for i, (label, val, fmt, color) in enumerate(kpis, 5):
        a, b = wd.cell(i, 1, label), wd.cell(i, 2, val if val is not None else "—")
        a.border = b.border = BOX
        b.font = Font(bold=True, color=color, size=12)
        b.alignment = Alignment(horizontal="right")
        if fmt and val is not None:
            b.number_format = fmt
    ar = 5 + len(kpis) + 1
    wd.cell(ar, 1, "Análisis y alertas").font = Font(bold=True, size=13)
    colors = {"success": GREEN, "warning": "D97706", "danger": RED, "info": BLUE}
    for i, a in enumerate(summ["alerts"], ar + 1):
        wd.cell(i, 1, a["title"]).font = Font(bold=True, color=colors[a["level"]])
        wd.cell(i, 1).alignment = Alignment(vertical="top", wrap_text=True)
        wd.merge_cells(start_row=i, start_column=2, end_row=i, end_column=3)
        wd.cell(i, 2, a["message"]).alignment = Alignment(wrap_text=True, vertical="top")
        wd.row_dimensions[i].height = 15 * (1 + len(a["message"]) // 80)
    _widths(wd, [34, 22, 64])

    # Gráficos automáticos: leen las hojas Resumen mensual y Categorías.
    if months:
        bar = BarChart()
        bar.type, bar.title, bar.y_axis.title = "col", "Ingresos vs egresos por mes", config.CURRENCY
        bar.add_data(Reference(ws2, min_col=3, max_col=4, min_row=1, max_row=mlast), titles_from_data=True)
        bar.set_categories(Reference(ws2, min_col=1, min_row=2, max_row=mlast))
        bar.series[0].graphicalProperties.solidFill = GREEN
        bar.series[1].graphicalProperties.solidFill = RED
        bar.height, bar.width = 8, 16
        wd.add_chart(bar, "E4")

        line = LineChart()
        line.title, line.y_axis.title = "Evolución del balance acumulado", config.CURRENCY
        line.add_data(Reference(ws2, min_col=8, min_row=1, max_row=mlast), titles_from_data=True)
        line.set_categories(Reference(ws2, min_col=1, min_row=2, max_row=mlast))
        line.series[0].graphicalProperties.line.solidFill = BLUE
        line.series[0].graphicalProperties.line.width = 28000
        line.height, line.width = 8, 16
        wd.add_chart(line, "O4")

        sav = BarChart()
        sav.type, sav.title, sav.y_axis.title = "col", "Ahorro mensual (balance del mes)", config.CURRENCY
        sav.add_data(Reference(ws2, min_col=5, min_row=1, max_row=mlast), titles_from_data=True)
        sav.set_categories(Reference(ws2, min_col=1, min_row=2, max_row=mlast))
        sav.series[0].graphicalProperties.solidFill = "0EA5E9"
        sav.series[0].invertIfNegative = False
        sav.height, sav.width = 8, 16
        wd.add_chart(sav, "O21")
    if cats:
        pie = PieChart()
        pie.title = "Distribución de gastos por categoría"
        pie.add_data(Reference(ws3, min_col=2, min_row=2, max_row=clast), titles_from_data=True)
        pie.set_categories(Reference(ws3, min_col=1, min_row=3, max_row=clast))
        pie.dataLabels = DataLabelList()
        pie.dataLabels.showPercent = True
        pie.dataLabels.showVal = pie.dataLabels.showCatName = False
        pie.dataLabels.showSerName = pie.dataLabels.showLegendKey = False
        pie.height, pie.width = 8, 16
        wd.add_chart(pie, "E21")

    wd.page_setup.orientation = "landscape"
    wd.sheet_properties.pageSetUpPr.fitToPage = True
    wd.page_setup.fitToWidth, wd.page_setup.fitToHeight = 1, 0

    wb.active = wb.sheetnames.index("Dashboard")
    for s in wb.worksheets:
        s.sheet_view.tabSelected = s.title == "Dashboard"
    wb.properties.title = "Control financiero personal"
    return wb


def regenerate(path: Path | None = None) -> Path:
    """Lee la base de datos y reescribe el Excel de forma atómica."""
    path = Path(path or config.EXCEL_PATH)
    with _lock:
        wb = build_workbook(db.list_movements())
        path.parent.mkdir(parents=True, exist_ok=True)
        fd, tmp = tempfile.mkstemp(suffix=".xlsx", dir=path.parent)
        os.close(fd)
        try:
            wb.save(tmp)
            os.replace(tmp, path)
        finally:
            if os.path.exists(tmp):
                os.remove(tmp)
    return path
