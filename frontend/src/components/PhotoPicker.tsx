import React, { useState } from "react";
import { View, StyleSheet, Pressable, Modal, Linking } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, shadow } from "@/src/theme";
import { AppText, Button } from "@/src/components/ui";
import { useToast } from "@/src/components/Toast";
import { pickFromCamera, pickFromLibrary, PickResult } from "@/src/photos";

export default function PhotoPicker({
  label,
  hint,
  photos,
  onChange,
  max = 8,
  single = false,
  testID,
}: {
  label: string;
  hint?: string;
  photos: string[];
  onChange: (photos: string[]) => void;
  max?: number;
  single?: boolean;
  testID?: string;
}) {
  const toast = useToast();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [blocked, setBlocked] = useState(false);

  const handle = (r: PickResult) => {
    if (r.status === "ok") {
      if (single) onChange([r.uri]);
      else onChange([...photos, r.uri].slice(0, max));
      setSheetOpen(false);
    } else if (r.status === "blocked") {
      setBlocked(true);
    } else if (r.status === "denied") {
      toast.show("Permiso denegado. Puedes intentarlo de nuevo.", "error");
      setSheetOpen(false);
    } else {
      setSheetOpen(false);
    }
  };

  const openSheet = () => {
    setBlocked(false);
    setSheetOpen(true);
  };

  const remove = (idx: number) => onChange(photos.filter((_, i) => i !== idx));

  const canAdd = single ? photos.length === 0 : photos.length < max;

  return (
    <View style={styles.wrap} testID={testID}>
      <AppText weight="semibold" size={14} color={colors.onSurfaceSecondary}>
        {label}
      </AppText>
      {hint ? (
        <AppText size={12} color={colors.muted} style={{ marginTop: 2 }}>
          {hint}
        </AppText>
      ) : null}

      <View style={styles.grid}>
        {photos.map((uri, idx) => (
          <View key={idx} style={styles.thumbWrap}>
            <Image source={{ uri }} style={styles.thumb} contentFit="cover" />
            <Pressable
              testID={`${testID}-remove-${idx}`}
              onPress={() => remove(idx)}
              style={styles.removeBtn}
              hitSlop={6}
            >
              <Ionicons name="close" size={14} color={colors.white} />
            </Pressable>
          </View>
        ))}
        {canAdd && (
          <Pressable testID={`${testID}-add`} onPress={openSheet} style={styles.addTile}>
            <Ionicons name="camera" size={24} color={colors.brand} />
            <AppText size={11} color={colors.brand} weight="medium">
              Añadir
            </AppText>
          </Pressable>
        )}
      </View>

      <Modal visible={sheetOpen} transparent animationType="fade" onRequestClose={() => setSheetOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setSheetOpen(false)} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          {blocked ? (
            <View style={{ gap: spacing.md }}>
              <AppText weight="displaySemiBold" size={16} color={colors.onSurface}>
                Permiso necesario
              </AppText>
              <AppText size={13} color={colors.onSurfaceSecondary}>
                Para adjuntar fotos, activa el acceso a la cámara y galería en los ajustes del dispositivo.
              </AppText>
              <Button
                title="Abrir Ajustes"
                testID={`${testID}-open-settings`}
                onPress={() => {
                  Linking.openSettings();
                  setSheetOpen(false);
                }}
              />
            </View>
          ) : (
            <>
              <AppText weight="displaySemiBold" size={16} color={colors.onSurface} style={{ marginBottom: spacing.md }}>
                Añadir foto
              </AppText>
              <Pressable
                testID={`${testID}-camera`}
                style={styles.opt}
                onPress={async () => handle(await pickFromCamera())}
              >
                <Ionicons name="camera-outline" size={22} color={colors.brand} />
                <AppText size={15} color={colors.onSurface}>
                  Hacer foto
                </AppText>
              </Pressable>
              <Pressable
                testID={`${testID}-library`}
                style={styles.opt}
                onPress={async () => handle(await pickFromLibrary())}
              >
                <Ionicons name="images-outline" size={22} color={colors.brand} />
                <AppText size={15} color={colors.onSurface}>
                  Elegir de la galería
                </AppText>
              </Pressable>
            </>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.lg },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.md },
  thumbWrap: { width: 84, height: 84, borderRadius: radius.md, overflow: "hidden" },
  thumb: { width: "100%", height: "100%" },
  removeBtn: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(15,36,56,0.7)",
    alignItems: "center",
    justifyContent: "center",
  },
  addTile: {
    width: 84,
    height: 84,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: "dashed",
    backgroundColor: colors.surfaceInput,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(15,36,56,0.4)" },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surfaceCard,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    ...shadow.card,
  },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: spacing.md },
  opt: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
});
