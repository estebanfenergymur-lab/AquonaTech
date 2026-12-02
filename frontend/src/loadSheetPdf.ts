import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import { AQUONA_LOGO_BASE64 } from "@/src/logo";
import { LoadSheetItem } from "@/src/api";

function esc(v: any): string {
  if (v === null || v === undefined || v === "") return "—";
  return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const fmtQty = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

export function buildLoadSheetHtml(opts: {
  technicianName: string;
  loadDate: string;
  destination?: string;
  contract?: string;
  contractAmount?: number | null;
  paymentType?: "contado" | "financiado" | null;
  items: LoadSheetItem[];
  notes?: string;
  createdBy?: string;
}): string {
  const rows = opts.items
    .map(
      (it, i) =>
        `<tr><td class="num">${i + 1}</td><td class="code">${esc(it.code)}</td><td class="prod">${esc(it.name)}</td><td class="qty">${fmtQty(it.qty)}</td><td class="chk"></td></tr>`,
    )
    .join("");
  const list = rows
    ? `<table class="prods"><thead><tr><th class="num">#</th><th class="code">Código</th><th>Producto</th><th class="qty">Cant.</th><th class="chk">Cargado</th></tr></thead><tbody>${rows}</tbody></table>`
    : `<div class="empty">Sin productos indicados</div>`;
  const totalUnits = opts.items.reduce((a, it) => a + (Number(it.qty) || 0), 0);

  const amount =
    opts.contractAmount !== null && opts.contractAmount !== undefined && !isNaN(Number(opts.contractAmount))
      ? `${Number(opts.contractAmount).toFixed(2)} €`
      : "—";
  const pay =
    opts.paymentType === "contado" ? "Contado" : opts.paymentType === "financiado" ? "Financiado" : "—";

  const contractBlock =
    opts.contract || opts.contractAmount || opts.paymentType
      ? `<div class="section-title">Contrato</div>
    <table class="fields">
      <tr><td class="k">Nº de contrato</td><td class="v">${esc(opts.contract)}</td></tr>
      <tr><td class="k">Importe del contrato</td><td class="v">${amount}</td></tr>
      <tr><td class="k">Forma de pago</td><td class="v">${pay}</td></tr>
    </table>`
      : "";

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, Helvetica, Arial, sans-serif; color:#0F2438; margin:0; padding:32px; font-size:13px; line-height:1.5; }
    .head { display:flex; align-items:center; justify-content:space-between; border-bottom:3px solid #12659E; padding-bottom:14px; margin-bottom:18px; }
    .logo { height:50px; }
    .doc-title { text-align:right; }
    .doc-title h1 { font-size:20px; color:#0E4E7A; margin:0; }
    .doc-title small { color:#6B8199; font-size:11px; letter-spacing:1px; }
    .grid { display:flex; gap:16px; margin-bottom:8px; }
    .box { flex:1; background:#F1F6FB; border-radius:8px; padding:12px 14px; }
    .box .k { font-size:10px; color:#6B8199; text-transform:uppercase; letter-spacing:1px; }
    .box .v { font-size:14px; font-weight:700; color:#0E4E7A; margin-top:2px; }
    .section-title { background:#DCEAF5; color:#0E4E7A; font-weight:700; font-size:13px; padding:6px 10px; border-radius:6px; margin:16px 0 8px; }
    .prods { width:100%; border-collapse:collapse; }
    .prods th { text-align:left; font-size:11px; color:#3A5568; padding:6px 8px; border-bottom:2px solid #94AEC4; }
    .prods td { padding:8px; border-bottom:1px solid #E2ECF4; font-size:13px; }
    .prods .num { width:36px; color:#6B8199; }
    .prods .code { width:120px; font-family: Menlo, monospace; font-size:12px; color:#0E4E7A; font-weight:600; }
    .prods .qty { width:60px; text-align:center; font-weight:700; }
    .prods .chk { width:70px; text-align:center; }
    .prods td.chk::before { content:""; display:inline-block; width:14px; height:14px; border:1.5px solid #94AEC4; border-radius:3px; }
    .total { text-align:right; font-size:12px; color:#3A5568; margin-top:6px; }
    .empty { color:#6B8199; font-style:italic; }
    .fields { width:100%; border-collapse:collapse; }
    .fields td { padding:7px 8px; font-size:12px; border-bottom:1px solid #EEF3F8; }
    .fields .k { color:#3A5568; width:45%; }
    .fields .v { color:#0F2438; font-weight:600; }
    .notes { background:#F1F6FB; border-radius:8px; padding:12px 14px; font-size:12px; white-space:pre-wrap; }
    .sigs { display:flex; gap:32px; margin-top:36px; }
    .sig { flex:1; }
    .sig-title { font-size:12px; color:#3A5568; font-weight:600; margin-bottom:56px; }
    .sig-line { border-top:1px solid #94AEC4; }
    .footer { margin-top:28px; text-align:center; font-size:10px; color:#94AEC4; border-top:1px solid #E2ECF4; padding-top:10px; }
  </style></head>
  <body>
    <div class="head">
      <img src="${AQUONA_LOGO_BASE64}" class="logo"/>
      <div class="doc-title"><h1>HOJA DE CARGA</h1><small>MATERIAL PARA TÉCNICO</small></div>
    </div>

    <div class="grid">
      <div class="box"><div class="k">Técnico</div><div class="v">${esc(opts.technicianName)}</div></div>
      <div class="box"><div class="k">Fecha de carga</div><div class="v">${esc(opts.loadDate)}</div></div>
      <div class="box"><div class="k">Destino</div><div class="v">${esc(opts.destination)}</div></div>
    </div>

    ${contractBlock}

    <div class="section-title">Productos a cargar</div>
    ${list}
    ${rows ? `<div class="total">${opts.items.length} referencia${opts.items.length === 1 ? "" : "s"} · ${fmtQty(totalUnits)} unidades</div>` : ""}

    ${opts.notes ? `<div class="section-title">Observaciones</div><div class="notes">${esc(opts.notes)}</div>` : ""}

    <div class="sigs">
      <div class="sig"><div class="sig-title">Entrega (almacén)</div><div class="sig-line"></div></div>
      <div class="sig"><div class="sig-title">Recibe (técnico)</div><div class="sig-line"></div></div>
    </div>

    <div class="footer">AQUONA · Hoja de carga generada por ${esc(opts.createdBy)} desde la app de servicio técnico</div>
  </body></html>`;
}

export async function exportLoadSheetPdf(html: string) {
  if (Platform.OS === "web") {
    await Print.printAsync({ html });
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf" });
  }
}
