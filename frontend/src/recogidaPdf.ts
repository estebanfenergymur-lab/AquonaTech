import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import { AQUONA_LOGO_BASE64 } from "@/src/logo";

function esc(v: any): string {
  if (v === null || v === undefined || v === "") return "—";
  return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function buildRecogidaHtml(opts: {
  clienteNombre?: string;
  dni?: string;
  fecha?: string;
  items?: string[];
  clientSignature?: string | null;
}): string {
  const items = (opts.items || []).filter((i) => i && i.trim() !== "");
  const rows = items
    .map(
      (it, i) =>
        `<tr><td class="num">${i + 1}º</td><td class="prod">${esc(it)}</td></tr>`,
    )
    .join("");
  const list = rows
    ? `<table class="prods">${rows}</table>`
    : `<div class="empty">Sin productos indicados</div>`;

  const sig = opts.clientSignature
    ? `<img src="${opts.clientSignature}" class="sig-img"/>`
    : `<div class="sig-empty"></div>`;

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, Helvetica, Arial, sans-serif; color:#0F2438; margin:0; padding:32px; font-size:13px; line-height:1.5; }
    .head { display:flex; align-items:center; justify-content:space-between; border-bottom:3px solid #12659E; padding-bottom:14px; margin-bottom:18px; }
    .brand-sig { font-size:18px; font-weight:800; color:#0E4E7A; letter-spacing:1px; }
    .brand-sig small { display:block; font-size:10px; font-weight:600; color:#6B8199; letter-spacing:2px; }
    .logo { height:50px; }
    h1 { font-size:19px; color:#0E4E7A; text-align:center; margin:6px 0 4px; }
    .subtitle { text-align:center; color:#3A5568; margin-bottom:18px; font-size:12px; }
    .box { background:#F1F6FB; border-radius:8px; padding:14px 16px; margin-bottom:16px; }
    .legal { font-size:11px; color:#3A5568; text-align:justify; }
    .section-title { background:#DCEAF5; color:#0E4E7A; font-weight:700; font-size:13px; padding:6px 10px; border-radius:6px; margin:16px 0 8px; }
    .prods { width:100%; border-collapse:collapse; }
    .prods td { padding:8px 10px; border-bottom:1px solid #E2ECF4; font-size:13px; }
    .prods .num { width:44px; font-weight:700; color:#0E4E7A; }
    .empty { color:#6B8199; font-style:italic; }
    .fields { width:100%; border-collapse:collapse; margin-top:10px; }
    .fields td { padding:7px 8px; font-size:12px; border-bottom:1px solid #EEF3F8; }
    .fields .k { color:#3A5568; width:45%; }
    .fields .v { color:#0F2438; font-weight:600; }
    .sig-wrap { margin-top:24px; }
    .sig-title { font-size:12px; color:#3A5568; font-weight:600; margin-bottom:6px; }
    .sig-img { height:80px; object-fit:contain; }
    .sig-empty { height:80px; }
    .sig-line { border-top:1px solid #94AEC4; margin-top:4px; width:60%; }
    .footer { margin-top:28px; text-align:center; font-size:10px; color:#94AEC4; border-top:1px solid #E2ECF4; padding-top:10px; }
  </style></head>
  <body>
    <div class="head">
      <div class="brand-sig">GRUPO SIGLHOGAR<small>SERVICIOS PARA EL HOGAR</small></div>
      <img src="${AQUONA_LOGO_BASE64}" class="logo"/>
    </div>

    <h1>Servicio de recogida de muebles y enseres</h1>
    <div class="subtitle">Documento de solicitud de recogida — Servicio gratuito</div>

    <div class="box legal">
      El cliente solicita, por petición expresa, el servicio gratuito de recogida de los muebles y enseres
      que se relacionan a continuación. De conformidad con los artículos 66 bis y 76.1 de la Ley 3/2014,
      de 27 de marzo, por la que se modifica el texto refundido de la Ley General para la Defensa de los
      Consumidores y Usuarios, el cliente autoriza la retirada de los productos indicados.
    </div>

    <div class="section-title">Productos a recoger</div>
    ${list}

    <div class="section-title">Datos del cliente solicitante</div>
    <table class="fields">
      <tr><td class="k">Nombre cliente solicitante</td><td class="v">${esc(opts.clienteNombre)}</td></tr>
      <tr><td class="k">D.N.I. cliente solicitante</td><td class="v">${esc(opts.dni)}</td></tr>
      <tr><td class="k">Fecha solicitud recogida</td><td class="v">${esc(opts.fecha)}</td></tr>
    </table>

    <div class="box legal" style="margin-top:16px;">
      El cliente declara que los productos entregados son de su propiedad y consiente su recogida y
      tratamiento conforme a la normativa vigente de residuos y protección de datos.
    </div>

    <div class="sig-wrap">
      <div class="sig-title">Firma cliente solicitante</div>
      ${sig}
      <div class="sig-line"></div>
    </div>

    <div class="footer">Grupo Siglhogar · AQUONA · Documento generado desde la app de servicio técnico</div>
  </body></html>`;
}

export async function exportRecogidaPdf(html: string) {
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
