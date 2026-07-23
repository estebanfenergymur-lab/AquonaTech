import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import { AQUONA_LOGO_BASE64 } from "@/src/logo";
import { MACHINE_IMAGES } from "@/src/machines";
import { MODEL_IMAGES, FAMILY_IMAGE_OVERRIDES } from "@/src/machineModels";
import type { Template } from "@/src/api";
import type { LineItem } from "@/src/context/DraftContext";

function esc(v: any): string {
  if (v === null || v === undefined || v === "") return "—";
  return String(v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const euro = (n: number) => `${n.toFixed(2)} €`;

export function buildReportHtml(opts: {
  template: Template;
  values: Record<string, any>;
  lineItems: LineItem[];
  clientName?: string;
  clientSignature?: string | null;
  techSignature?: string | null;
  techName?: string;
  paymentMethod?: string | null;
  paymentPhoto?: string | null;
  equipmentPhoto?: string | null;
  photos?: string[];
}): string {
  const { template, values, lineItems, clientSignature, techSignature, techName } = opts;
  const clientName = opts.clientName;
  const equipmentPhoto = opts.equipmentPhoto;
  const photos = opts.photos || [];
  const paymentMethod = opts.paymentMethod;
  const paymentPhoto = opts.paymentPhoto;

  const sectionsHtml = template.sections
    .map((sec) => {
      const rows = sec.fields
        .map((f) => {
          let val = values[f.key];
          if (f.type === "checkbox") val = val ? "Sí" : "No";
          if (f.type === "gasnogas") val = val ? val : "—";
          return `<tr><td class="k">${esc(f.label)}</td><td class="v">${esc(val)}</td></tr>`;
        })
        .join("");
      return `<div class="section"><div class="section-title">${esc(sec.title)}</div>
        <table class="fields">${rows}</table></div>`;
    })
    .join("");

  const subtotal = lineItems.reduce((s, i) => s + i.price * i.qty, 0);
  const lineRows = lineItems
    .map(
      (i) =>
        `<tr><td>${esc(i.name)}</td><td class="c">${i.qty}</td><td class="r">${euro(
          i.price,
        )}</td><td class="r">${euro(i.price * i.qty)}</td></tr>`,
    )
    .join("");

  const pricingHtml = lineItems.length
    ? `<div class="section"><div class="section-title">Conceptos y precios</div>
      <table class="price">
        <tr class="phead"><th>Concepto</th><th class="c">Cant.</th><th class="r">Precio</th><th class="r">Importe</th></tr>
        ${lineRows}
        <tr class="total"><td colspan="3" class="r">TOTAL</td><td class="r">${euro(subtotal)}</td></tr>
      </table></div>`
    : "";

  const sig = (title: string, name: string | undefined, data?: string | null) =>
    `<div class="sig"><div class="sig-title">${title}</div>
      ${data ? `<img src="${data}" class="sig-img"/>` : `<div class="sig-empty"></div>`}
      <div class="sig-line"></div>
      ${name ? `<div class="sig-name">${esc(name)}</div>` : ""}</div>`;

  const today = new Date().toLocaleDateString("es-ES");

  const equipmentHtml = equipmentPhoto
    ? `<div class="section"><div class="section-title">Fotografía del equipo</div>
        <img src="${equipmentPhoto}" class="equip-img"/></div>`
    : "";

  const photosHtml = photos.length
    ? `<div class="section"><div class="section-title">Fotografías de la instalación</div>
        <div class="gallery">${photos.map((p) => `<img src="${p}" class="gal-img"/>`).join("")}</div></div>`
    : "";

  const serialShots: string[] = [];
  template.sections.forEach((sec) => {
    sec.fields.forEach((f) => {
      const shot = values[`${f.key}__foto`];
      if (shot) {
        serialShots.push(
          `<div style="margin-bottom:8px;"><div style="font-size:12px;color:#3A5568;margin-bottom:4px;">${esc(f.label)}</div><img src="${shot}" class="equip-img"/></div>`,
        );
      }
    });
  });
  const serialPhotosHtml = serialShots.length
    ? `<div class="section"><div class="section-title">Etiquetas de nº de serie</div>${serialShots.join("")}</div>`
    : "";

  const paymentLabels: Record<string, string> = { efectivo: "Efectivo", tarjeta: "Tarjeta", transferencia: "Transferencia" };
  const paymentPhotoCaption = paymentMethod === "transferencia" ? "Justificante de transferencia" : "Boleta del datáfono";
  const paymentHtml = paymentMethod
    ? `<div class="section"><div class="section-title">Forma de pago</div>
        <table class="fields"><tr><td class="k">Método</td><td class="v">${
          paymentLabels[paymentMethod] || esc(paymentMethod)
        }</td></tr></table>
        ${paymentPhoto ? `<div style="margin-top:8px;"><div style="font-size:12px;color:#3A5568;margin-bottom:4px;">${paymentPhotoCaption}</div><img src="${paymentPhoto}" class="equip-img"/></div>` : ""}</div>`
    : "";
  const modelImg = values.modelo && MODEL_IMAGES[values.modelo] ? MODEL_IMAGES[values.modelo] : null;
  const familyImg = template.image ? (FAMILY_IMAGE_OVERRIDES[template.image] || MACHINE_IMAGES[template.image]) : null;
  const machineImg = modelImg || familyImg || null;
  const machineHtml = machineImg
    ? `<div class="machine"><img src="${machineImg}" class="machine-img"/></div>`
    : "";

  const resumenHtml = values.resumen_ia
    ? `<div class="section"><div class="section-title">Resumen</div>
        <div style="font-size:12px;color:#0F2438;line-height:1.5;">${esc(values.resumen_ia)}</div></div>`
    : "";

  const clientMetaHtml = values.tipo_pago
    ? `<div class="section"><div class="section-title">Tipo de cliente</div>
        <table class="fields"><tr><td class="k">Forma de pago</td><td class="v">${
          values.tipo_pago === "financiado" ? "Financiado" : "Contado"
        }</td></tr></table></div>`
    : "";

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #0F2438; margin: 0; padding: 28px; }
    .head { display:flex; align-items:center; justify-content:space-between; border-bottom: 3px solid #12659E; padding-bottom: 14px; margin-bottom: 18px; }
    .logo { height: 54px; }
    .doc-meta { text-align:right; }
    .doc-type { font-size: 12px; color:#6B8199; text-transform:uppercase; letter-spacing:1px; }
    .doc-name { font-size: 20px; font-weight: 700; color:#0E4E7A; }
    .doc-sub { font-size: 12px; color:#3A5568; }
    .date { font-size: 11px; color:#6B8199; margin-top:4px; }
    .section { margin-bottom: 16px; }
    .section-title { background:#DCEAF5; color:#0E4E7A; font-weight:700; font-size:13px; padding:6px 10px; border-radius:6px; margin-bottom:6px; }
    table { width:100%; border-collapse: collapse; }
    .fields td { padding:5px 8px; font-size:12px; border-bottom:1px solid #EEF3F8; vertical-align:top; }
    .fields .k { color:#3A5568; width:55%; }
    .fields .v { color:#0F2438; font-weight:600; }
    .price th, .price td { padding:6px 8px; font-size:12px; border-bottom:1px solid #E2ECF4; }
    .price .phead { background:#F1F6FB; color:#3A5568; text-align:left; }
    .price .c { text-align:center; } .price .r { text-align:right; }
    .price .total td { font-weight:700; color:#0E4E7A; border-top:2px solid #12659E; font-size:13px; }
    .sigs { display:flex; gap:24px; margin-top:26px; }
    .sig { flex:1; }
    .sig-title { font-size:12px; color:#3A5568; font-weight:600; margin-bottom:6px; }
    .sig-img { height:70px; object-fit:contain; }
    .sig-empty { height:70px; }
    .sig-line { border-top:1px solid #94AEC4; margin-top:4px; }
    .sig-name { font-size:12px; color:#0F2438; font-weight:600; margin-top:4px; }
    .equip-img { max-height:220px; max-width:100%; border-radius:8px; border:1px solid #E2ECF4; }
    .gallery { display:flex; flex-wrap:wrap; gap:8px; }
    .gal-img { width:31%; height:120px; object-fit:cover; border-radius:6px; border:1px solid #E2ECF4; }
    .machine { text-align:center; margin: 4px 0 14px; }
    .machine-img { max-height:180px; max-width:70%; object-fit:contain; }
    .footer { margin-top:28px; text-align:center; font-size:10px; color:#94AEC4; border-top:1px solid #E2ECF4; padding-top:10px; }
  </style></head>
  <body>
    <div class="head">
      <img src="${AQUONA_LOGO_BASE64}" class="logo"/>
      <div class="doc-meta">
        <div class="doc-type">Parte de ${template.category === "revisiones" ? "revisión" : "instalación"}</div>
        <div class="doc-name">${esc(template.name)}</div>
        <div class="doc-sub">${esc(template.subtitle)}</div>
        <div class="date">Emitido: ${today}</div>
      </div>
    </div>
    ${machineHtml}
    ${sectionsHtml}
    ${clientMetaHtml}
    ${resumenHtml}
    ${equipmentHtml}
    ${pricingHtml}
    ${paymentHtml}
    ${serialPhotosHtml}
    ${photosHtml}
    <div class="sigs">
      ${sig("Vº Bº Cliente", clientName, clientSignature)}
      ${sig("Montador", techName, techSignature)}
    </div>
    <div class="footer">AQUONA · Documento generado desde la app de servicio técnico</div>
  </body></html>`;
}

export async function exportReportPdf(html: string) {
  const { uri } = await Print.printToFileAsync({ html });
  if (Platform.OS === "web") {
    // On web, open print dialog
    await Print.printAsync({ html });
    return;
  }
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf" });
  }
}

export async function getReportPdfBase64(html: string): Promise<string> {
  const res = await Print.printToFileAsync({ html, base64: true });
  return res.base64 || "";
}
