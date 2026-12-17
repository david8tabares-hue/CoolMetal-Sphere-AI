'use strict';

/**
 * Inserta gráficos nativos de Excel (DrawingML) en un .xlsx ya generado.
 *
 * ExcelJS no sabe crear gráficos, así que se añaden aquí directamente al
 * paquete OOXML: un drawing por hoja y un chartN.xml por gráfico. Cada serie
 * apunta a un rango de celdas (p. ej. 'Resumen mensual'!$B$2:$B$13), de modo
 * que Excel redibuja el gráfico si cambian esos datos. También se incluye una
 * caché de valores para que el gráfico se vea antes de recalcular.
 */

const JSZip = require('jszip');

const NS = {
  c: 'http://schemas.openxmlformats.org/drawingml/2006/chart',
  a: 'http://schemas.openxmlformats.org/drawingml/2006/main',
  r: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
  xdr: 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing',
  pkgRel: 'http://schemas.openxmlformats.org/package/2006/relationships',
};
const REL_DRAWING = `${NS.r}/drawing`;
const REL_CHART = `${NS.r}/chart`;
const CT_DRAWING = 'application/vnd.openxmlformats-officedocument.drawing+xml';
const CT_CHART = 'application/vnd.openxmlformats-officedocument.drawingml.chart+xml';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const solid = (hex) => `<a:solidFill><a:srgbClr val="${hex}"/></a:solidFill>`;
const TEXT = '475467';
const GRID = 'E4E7EC';

function txPr(size = 900, color = TEXT, bold = false) {
  return `<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="${size}" b="${bold ? 1 : 0}">${solid(color)}</a:defRPr></a:pPr><a:endParaRPr lang="es-ES"/></a:p></c:txPr>`;
}

function strCache(values) {
  return `<c:strCache><c:ptCount val="${values.length}"/>${values
    .map((v, i) => `<c:pt idx="${i}"><c:v>${esc(v)}</c:v></c:pt>`).join('')}</c:strCache>`;
}

function numCache(values, format = 'General') {
  return `<c:numCache><c:formatCode>${esc(format)}</c:formatCode><c:ptCount val="${values.length}"/>${values
    .map((v, i) => `<c:pt idx="${i}"><c:v>${Number(v) || 0}</c:v></c:pt>`).join('')}</c:numCache>`;
}

function seriesXml(chart, s, i) {
  const isLine = chart.type === 'line';
  const style = isLine
    ? `<c:spPr><a:ln w="28575" cap="rnd">${solid(s.color)}<a:round/></a:ln></c:spPr>
       <c:marker><c:symbol val="circle"/><c:size val="6"/><c:spPr>${solid(s.color)}<a:ln w="9525">${solid('FFFFFF')}</a:ln></c:spPr></c:marker>`
    : `<c:spPr>${solid(s.color)}</c:spPr><c:invertIfNegative val="0"/>`;
  return `<c:ser><c:idx val="${i}"/><c:order val="${i}"/>
    <c:tx><c:v>${esc(s.name)}</c:v></c:tx>
    ${style}
    <c:cat><c:strRef><c:f>${esc(chart.categories.ref)}</c:f>${strCache(chart.categories.values)}</c:strRef></c:cat>
    <c:val><c:numRef><c:f>${esc(s.ref)}</c:f>${numCache(s.values, s.percent ? '0.0%' : '#,##0.00')}</c:numRef></c:val>
    ${isLine ? '<c:smooth val="0"/>' : ''}
  </c:ser>`;
}

function chartXml(chart) {
  const horizontal = chart.type === 'barH';
  const isLine = chart.type === 'line';
  const percent = chart.series.some((s) => s.percent);
  const series = chart.series.map((s, i) => seriesXml(chart, s, i)).join('');
  const axIds = '<c:axId val="500010"/><c:axId val="500020"/>';
  const plot = isLine
    ? `<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${series}<c:marker val="1"/>${axIds}</c:lineChart>`
    : `<c:barChart><c:barDir val="${horizontal ? 'bar' : 'col'}"/><c:grouping val="clustered"/><c:varyColors val="0"/>${series}<c:gapWidth val="${horizontal ? 50 : 80}"/><c:overlap val="-8"/>${axIds}</c:barChart>`;
  const noLine = '<c:spPr><a:ln><a:noFill/></a:ln></c:spPr>';
  const catAx = `<c:catAx><c:axId val="500010"/><c:scaling><c:orientation val="${horizontal ? 'maxMin' : 'minMax'}"/></c:scaling>
    <c:delete val="0"/><c:axPos val="${horizontal ? 'l' : 'b'}"/><c:numFmt formatCode="General" sourceLinked="0"/>
    <c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/>
    <c:spPr><a:ln w="9525">${solid('98A2B3')}</a:ln></c:spPr>${txPr()}
    <c:crossAx val="500020"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>`;
  const valAx = `<c:valAx><c:axId val="500020"/><c:scaling><c:orientation val="minMax"/></c:scaling>
    <c:delete val="0"/><c:axPos val="${horizontal ? 'b' : 'l'}"/>
    <c:majorGridlines><c:spPr><a:ln w="6350">${solid(GRID)}</a:ln></c:spPr></c:majorGridlines>
    <c:numFmt formatCode="${percent ? '0%' : '#,##0'}" sourceLinked="0"/>
    <c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>${noLine}${txPr()}
    <c:crossAx val="500010"/><c:crosses val="${horizontal ? 'max' : 'autoZero'}"/><c:crossBetween val="between"/></c:valAx>`;
  const legend = chart.series.length > 1
    ? `<c:legend><c:legendPos val="t"/><c:overlay val="0"/>${txPr(900)}</c:legend>`
    : '';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<c:chartSpace xmlns:c="${NS.c}" xmlns:a="${NS.a}" xmlns:r="${NS.r}">
  <c:roundedCorners val="0"/>
  <c:chart>
    <c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1200" b="1">${solid('1F2A44')}</a:defRPr></a:pPr><a:r><a:rPr lang="es-ES" sz="1200" b="1">${solid('1F2A44')}</a:rPr><a:t>${esc(chart.title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>
    <c:autoTitleDeleted val="0"/>
    <c:plotArea><c:layout/>${plot}${catAx}${valAx}</c:plotArea>
    ${legend}
    <c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/>
  </c:chart>
  <c:spPr>${solid('FFFFFF')}<a:ln w="9525">${solid(GRID)}</a:ln></c:spPr>
</c:chartSpace>`;
}

function anchorXml(chart, i) {
  const { col, row, cols, rows } = chart.anchor;
  return `<xdr:twoCellAnchor editAs="oneCell">
    <xdr:from><xdr:col>${col}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from>
    <xdr:to><xdr:col>${col + cols}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${row + rows}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>
    <xdr:graphicFrame macro="">
      <xdr:nvGraphicFramePr><xdr:cNvPr id="${i + 2}" name="${esc(chart.title)}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>
      <xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm>
      <a:graphic><a:graphicData uri="${NS.c}"><c:chart xmlns:c="${NS.c}" xmlns:r="${NS.r}" r:id="rIdChart${i + 1}"/></a:graphicData></a:graphic>
    </xdr:graphicFrame>
    <xdr:clientData/>
  </xdr:twoCellAnchor>`;
}

/** Ruta del XML de la hoja número `sheetNumber` (1 = primera) según workbook.xml. */
async function sheetPath(zip, sheetNumber) {
  const wbXml = await zip.file('xl/workbook.xml').async('string');
  const relsXml = await zip.file('xl/_rels/workbook.xml.rels').async('string');
  const sheets = [...wbXml.matchAll(/<sheet\b[^>]*\br:id="([^"]+)"/g)].map((m) => m[1]);
  const rid = sheets[sheetNumber - 1];
  if (!rid) throw new Error(`La hoja ${sheetNumber} no existe`);
  const rel = [...relsXml.matchAll(/<Relationship\b[^>]*>/g)].map((m) => m[0]).find((r) => r.includes(`Id="${rid}"`));
  const target = rel.match(/Target="([^"]+)"/)[1].replace(/^\/?xl\//, '');
  return `xl/${target.replace(/^\//, '')}`;
}

/**
 * @param {Buffer} buffer  .xlsx generado por ExcelJS
 * @param {number} sheetNumber  hoja (1-based) donde dibujar los gráficos
 * @param {Array} charts  [{type:'bar'|'barH'|'line', title, categories:{ref,values}, series:[{name,ref,values,color,percent?}], anchor:{col,row,cols,rows}}]
 */
async function addCharts(buffer, sheetNumber, charts) {
  if (!charts.length) return buffer;
  const zip = await JSZip.loadAsync(buffer);

  // Números libres para no chocar con drawings/charts existentes.
  const nextFree = (prefix) => {
    let n = 1;
    while (zip.file(`${prefix}${n}.xml`)) n += 1;
    return n;
  };
  const drawingN = nextFree('xl/drawings/drawing');
  const firstChartN = nextFree('xl/charts/chart');

  const sheetFile = await sheetPath(zip, sheetNumber);
  const sheetName = sheetFile.split('/').pop();
  const sheetRelsFile = `xl/worksheets/_rels/${sheetName}.rels`;

  // 1. Partes de los gráficos y su drawing.
  const drawingRels = [];
  charts.forEach((chart, i) => {
    const n = firstChartN + i;
    zip.file(`xl/charts/chart${n}.xml`, chartXml(chart));
    drawingRels.push(`<Relationship Id="rIdChart${i + 1}" Type="${REL_CHART}" Target="../charts/chart${n}.xml"/>`);
  });
  zip.file(`xl/drawings/drawing${drawingN}.xml`,
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<xdr:wsDr xmlns:xdr="${NS.xdr}" xmlns:a="${NS.a}">${charts.map(anchorXml).join('')}</xdr:wsDr>`);
  zip.file(`xl/drawings/_rels/drawing${drawingN}.xml.rels`,
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="${NS.pkgRel}">${drawingRels.join('')}</Relationships>`);

  // 2. Relación hoja → drawing.
  const drawingRelId = 'rIdDrawingCharts';
  const relEntry = `<Relationship Id="${drawingRelId}" Type="${REL_DRAWING}" Target="../drawings/drawing${drawingN}.xml"/>`;
  const existingRels = zip.file(sheetRelsFile) ? await zip.file(sheetRelsFile).async('string') : null;
  zip.file(sheetRelsFile, existingRels
    ? existingRels.replace('</Relationships>', `${relEntry}</Relationships>`)
    : `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="${NS.pkgRel}">${relEntry}</Relationships>`);

  // 3. <drawing r:id> en la hoja, en la posición que exige el esquema
  //    (antes de legacyDrawing / tableParts / extLst, o al final).
  let sheetXml = await zip.file(sheetFile).async('string');
  if (/<drawing\b/.test(sheetXml)) throw new Error('La hoja ya tiene un drawing');
  if (!/xmlns:r=/.test(sheetXml.slice(0, sheetXml.indexOf('>', sheetXml.indexOf('<worksheet'))))) {
    sheetXml = sheetXml.replace('<worksheet', `<worksheet xmlns:r="${NS.r}"`);
  }
  const tag = `<drawing r:id="${drawingRelId}"/>`;
  const before = ['<legacyDrawing', '<legacyDrawingHF', '<picture', '<oleObjects', '<controls', '<webPublishItems', '<tableParts', '<extLst']
    .map((t) => sheetXml.indexOf(t)).filter((i) => i >= 0);
  const at = before.length ? Math.min(...before) : sheetXml.lastIndexOf('</worksheet>');
  sheetXml = sheetXml.slice(0, at) + tag + sheetXml.slice(at);
  zip.file(sheetFile, sheetXml);

  // 4. Tipos de contenido.
  let ct = await zip.file('[Content_Types].xml').async('string');
  const overrides = [`<Override PartName="/xl/drawings/drawing${drawingN}.xml" ContentType="${CT_DRAWING}"/>`,
    ...charts.map((_, i) => `<Override PartName="/xl/charts/chart${firstChartN + i}.xml" ContentType="${CT_CHART}"/>`)];
  ct = ct.replace('</Types>', `${overrides.join('')}</Types>`);
  zip.file('[Content_Types].xml', ct);

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}

module.exports = { addCharts, chartXml };
