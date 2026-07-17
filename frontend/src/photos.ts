import * as ImagePicker from "expo-image-picker";

export type PickResult =
  | { status: "ok"; uri: string }
  | { status: "cancelled" }
  | { status: "denied" }
  | { status: "blocked" };

const OPTIONS: ImagePicker.ImagePickerOptions = {
  base64: true,
  quality: 0.4,
  allowsEditing: false,
  mediaTypes: ["images"],
};

function toDataUri(asset: ImagePicker.ImagePickerAsset): string {
  return `data:image/jpeg;base64,${asset.base64}`;
}

export async function pickFromCamera(): Promise<PickResult> {
  const perm = await ImagePicker.getCameraPermissionsAsync();
  let status = perm.status;
  if (status !== "granted") {
    if (!perm.canAskAgain) return { status: "blocked" };
    const req = await ImagePicker.requestCameraPermissionsAsync();
    status = req.status;
    if (status !== "granted") return { status: req.canAskAgain ? "denied" : "blocked" };
  }
  const res = await ImagePicker.launchCameraAsync(OPTIONS);
  if (res.canceled || !res.assets?.[0]?.base64) return { status: "cancelled" };
  return { status: "ok", uri: toDataUri(res.assets[0]) };
}

export async function pickFromLibrary(): Promise<PickResult> {
  const perm = await ImagePicker.getMediaLibraryPermissionsAsync();
  let status = perm.status;
  if (status !== "granted") {
    if (!perm.canAskAgain) return { status: "blocked" };
    const req = await ImagePicker.requestMediaLibraryPermissionsAsync();
    status = req.status;
    if (status !== "granted") return { status: req.canAskAgain ? "denied" : "blocked" };
  }
  const res = await ImagePicker.launchImageLibraryAsync(OPTIONS);
  if (res.canceled || !res.assets?.[0]?.base64) return { status: "cancelled" };
  return { status: "ok", uri: toDataUri(res.assets[0]) };
}
