// Inserta gráficos nativos de Excel (DrawingML) en un .xlsx generado por ExcelJS.
// ExcelJS no sabe crear gráficos, así que se añaden al paquete OOXML con JSZip.
// Los gráficos referencian rangos de celdas reales: Excel los recalcula solo si
// cambian los datos, y llevan valores en caché para que se vean al abrir el archivo.
import JSZip from 'jszip';

const NS_C = 'http://schemas.openxmlformats.org/drawingml/2006/chart';
const NS_A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const NS_XDR = 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing';
const REL_CHART = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart';
const REL_DRAWING = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const strCache = (vals) =>
  `<c:strCache><c:ptCount val="${vals.length}"/>${vals.map((v, i) => `<c:pt idx="${i}"><c:v>${esc(v)}</c:v></c:pt>`).join('')}</c:strCache>`;
const numCache = (vals) =>
  `<c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="${vals.length}"/>${vals
    .map((v, i) => (v === null || v === undefined || !Number.isFinite(v) ? '' : `<c:pt idx="${i}"><c:v>${v}</c:v></c:pt>`))
    .join('')}</c:numCache>`;

const title = (t) =>
  `<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1200" b="1"/></a:pPr><a:r><a:rPr lang="es-ES" sz="1200" b="1"><a:solidFill><a:srgbClr val="191919"/></a:solidFill></a:rPr><a:t>${esc(t)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title>`;

const txtPr = `<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="900"><a:solidFill><a:srgbClr val="666666"/></a:solidFill></a:defRPr></a:pPr><a:endParaRPr lang="es-ES"/></a:p></c:txPr>`;

function series(s, i, kind) {
  const fill = kind === 'line'
    ? `<c:spPr><a:ln w="28575" cap="rnd"><a:solidFill><a:srgbClr val="${s.color}"/></a:solidFill><a:round/></a:ln></c:spPr><c:marker><c:symbol val="circle"/><c:size val="6"/><c:spPr><a:solidFill><a:srgbClr val="${s.color}"/></a:solidFill><a:ln w="12700"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:ln></c:spPr></c:marker>`
    : `<c:spPr><a:solidFill><a:srgbClr val="${s.color}"/></a:solidFill></c:spPr><c:invertIfNegative val="0"/>`;
  return `<c:ser><c:idx val="${i}"/><c:order val="${i}"/>`
    + `<c:tx><c:strRef><c:f>${esc(s.nameRef)}</c:f>${strCache([s.name])}</c:strRef></c:tx>`
    + fill
    + `<c:cat><c:strRef><c:f>${esc(s.catRef)}</c:f>${strCache(s.categories)}</c:strRef></c:cat>`
    + `<c:val><c:numRef><c:f>${esc(s.valRef)}</c:f>${numCache(s.values)}</c:numRef></c:val>`
    + (kind === 'line' ? '<c:smooth val="0"/>' : '')
    + '</c:ser>';
}

/**
 * chart = { kind: 'column' | 'bar' | 'line', title, numFmt, series: [{ name, nameRef, catRef, valRef, categories, values, color }] }
 */
export function chartXml(chart) {
  const kind = chart.kind;
  const horizontal = kind === 'bar';
  const plot = kind === 'line'
    ? `<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${chart.series.map((s, i) => series(s, i, 'line')).join('')}<c:marker val="1"/><c:axId val="50010"/><c:axId val="50020"/></c:lineChart>`
    : `<c:barChart><c:barDir val="${horizontal ? 'bar' : 'col'}"/><c:grouping val="clustered"/><c:varyColors val="0"/>${chart.series.map((s, i) => series(s, i, 'bar')).join('')}<c:gapWidth val="70"/><c:overlap val="-8"/><c:axId val="50010"/><c:axId val="50020"/></c:barChart>`;
  const grid = '<c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="E6E6E6"/></a:solidFill></a:ln></c:spPr></c:majorGridlines>';
  const axisLine = '<c:spPr><a:ln w="9525"><a:solidFill><a:srgbClr val="BFBFBF"/></a:solidFill></a:ln></c:spPr>';
  const catAx = `<c:catAx><c:axId val="50010"/><c:scaling><c:orientation val="${horizontal ? 'maxMin' : 'minMax'}"/></c:scaling><c:delete val="0"/><c:axPos val="${horizontal ? 'l' : 'b'}"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/>${axisLine}${txtPr}<c:crossAx val="50020"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>`;
  const valAx = `<c:valAx><c:axId val="50020"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="${horizontal ? 'b' : 'l'}"/>${grid}<c:numFmt formatCode="${esc(chart.numFmt || '#,##0')}" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr>${txtPr}<c:crossAx val="50010"/><c:crosses val="${horizontal ? 'max' : 'autoZero'}"/><c:crossBetween val="between"/></c:valAx>`;
  const legend = chart.series.length > 1 ? `<c:legend><c:legendPos val="b"/><c:overlay val="0"/>${txtPr}</c:legend>` : '';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`
    + `<c:chartSpace xmlns:c="${NS_C}" xmlns:a="${NS_A}" xmlns:r="${NS_R}"><c:roundedCorners val="0"/>`
    + `<c:chart>${title(chart.title)}<c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>${plot}${catAx}${valAx}</c:plotArea>${legend}<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart>`
    + `<c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln w="9525"><a:solidFill><a:srgbClr val="E6E6E6"/></a:solidFill></a:ln></c:spPr>`
    + `</c:chartSpace>`;
}

function anchor(i, a) {
  return `<xdr:twoCellAnchor editAs="oneCell">`
    + `<xdr:from><xdr:col>${a.fromCol}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${a.fromRow}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from>`
    + `<xdr:to><xdr:col>${a.toCol}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${a.toRow}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>`
    + `<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${i + 2}" name="Gráfico ${i + 1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>`
    + `<xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm>`
    + `<a:graphic><a:graphicData uri="${NS_C}"><c:chart xmlns:c="${NS_C}" xmlns:r="${NS_R}" r:id="rId${i + 1}"/></a:graphicData></a:graphic>`
    + `</xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`;
}

/**
 * @param {Buffer} buffer  xlsx generado por ExcelJS
 * @param {number} sheetIndex  índice (1-based) de la hoja donde van los gráficos
 * @param {Array<{chart, anchor}>} charts
 */
export async function injectCharts(buffer, sheetIndex, charts) {
  if (!charts.length) return buffer;
  const zip = await JSZip.loadAsync(buffer);
  const sheetPath = `xl/worksheets/sheet${sheetIndex}.xml`;
  const relsPath = `xl/worksheets/_rels/sheet${sheetIndex}.xml.rels`;
  let sheet = await zip.file(sheetPath)?.async('string');
  if (!sheet) throw new Error(`No se encontró ${sheetPath}`);
  if (sheet.includes('<drawing ')) throw new Error('La hoja ya contiene un dibujo');

  // Numeración libre de archivos de gráfico / dibujo
  const existing = Object.keys(zip.files);
  const nextNum = (re) => existing.reduce((n, f) => { const m = re.exec(f); return m ? Math.max(n, +m[1]) : n; }, 0) + 1;
  let chartNum = nextNum(/^xl\/charts\/chart(\d+)\.xml$/);
  const drawingNum = nextNum(/^xl\/drawings\/drawing(\d+)\.xml$/);

  const drawingRels = [];
  const chartFiles = [];
  charts.forEach((c, i) => {
    const file = `chart${chartNum++}.xml`;
    chartFiles.push(file);
    zip.file(`xl/charts/${file}`, chartXml(c.chart));
    drawingRels.push(`<Relationship Id="rId${i + 1}" Type="${REL_CHART}" Target="../charts/${file}"/>`);
  });

  zip.file(
    `xl/drawings/drawing${drawingNum}.xml`,
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<xdr:wsDr xmlns:xdr="${NS_XDR}" xmlns:a="${NS_A}">${charts.map((c, i) => anchor(i, c.anchor)).join('')}</xdr:wsDr>`,
  );
  zip.file(
    `xl/drawings/_rels/drawing${drawingNum}.xml.rels`,
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${drawingRels.join('')}</Relationships>`,
  );

  // Relación hoja → dibujo
  const relId = 'rIdFinanzasDrawing1';
  const relXml = `<Relationship Id="${relId}" Type="${REL_DRAWING}" Target="../drawings/drawing${drawingNum}.xml"/>`;
  let rels = await zip.file(relsPath)?.async('string');
  rels = rels
    ? rels.replace('</Relationships>', `${relXml}</Relationships>`)
    : `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relXml}</Relationships>`;
  zip.file(relsPath, rels);

  // <drawing> debe ir antes de estos elementos según el esquema CT_Worksheet
  if (!/xmlns:r=/.test(sheet.slice(0, 600))) sheet = sheet.replace('<worksheet ', `<worksheet xmlns:r="${NS_R}" `);
  const after = ['<legacyDrawing', '<legacyDrawingHF', '<drawingHF', '<picture', '<oleObjects', '<controls', '<webPublishItems', '<tableParts', '<extLst', '</worksheet>'];
  const pos = Math.min(...after.map((t) => sheet.indexOf(t)).filter((p) => p >= 0));
  sheet = `${sheet.slice(0, pos)}<drawing r:id="${relId}"/>${sheet.slice(pos)}`;
  zip.file(sheetPath, sheet);

  // Tipos de contenido
  let ct = await zip.file('[Content_Types].xml').async('string');
  const overrides = [
    `<Override PartName="/xl/drawings/drawing${drawingNum}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`,
    ...chartFiles.map((f) => `<Override PartName="/xl/charts/${f}" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`),
  ];
  ct = ct.replace('</Types>', `${overrides.join('')}</Types>`);
  zip.file('[Content_Types].xml', ct);

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}
