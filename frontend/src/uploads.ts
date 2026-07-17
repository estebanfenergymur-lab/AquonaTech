import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Platform, Linking } from "react-native";
import { api } from "@/src/api";

// base64 chars per chunk (~525KB decoded) — safely under proxy body limits
const CHUNK = 700 * 1024;

async function readBase64(asset: DocumentPicker.DocumentPickerAsset): Promise<string> {
  if (Platform.OS === "web") {
    const file: any = (asset as any).file;
    if (!file) throw new Error("No se pudo leer el archivo");
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve((reader.result as string).split(",")[1] || "");
      reader.onerror = () => reject(new Error("No se pudo leer el archivo"));
      reader.readAsDataURL(file);
    });
  }
  return await FileSystem.readAsStringAsync(asset.uri, { encoding: "base64" as any });
}

export type UploadedFile = { file_id: string; file_name: string; file_size: number };

export async function pickAndUploadPdf(onProgress?: (p: number) => void): Promise<UploadedFile | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: "application/pdf",
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];
  const base64 = await readBase64(asset);
  const { upload_id } = await api.uploadInit({ file_name: asset.name || "documento.pdf", mime: "application/pdf" });
  const total = Math.max(1, Math.ceil(base64.length / CHUNK));
  for (let i = 0; i < total; i++) {
    const data = base64.slice(i * CHUNK, (i + 1) * CHUNK);
    await api.uploadChunk({ upload_id, index: i, data });
    onProgress?.((i + 1) / total);
  }
  return (await api.uploadComplete({ upload_id })) as UploadedFile;
}

export async function openResourceFile(resId: string, fileName?: string) {
  const url = await api.resourceFileUrl(resId);
  if (Platform.OS === "web") {
    await Linking.openURL(url);
    return;
  }
  const safeName = (fileName || `manual-${resId}.pdf`).replace(/[^\w.\-]/g, "_");
  const target = (FileSystem.cacheDirectory || "") + safeName;
  const { uri } = await FileSystem.downloadAsync(url, target);
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf" });
  else await Linking.openURL(url);
}
