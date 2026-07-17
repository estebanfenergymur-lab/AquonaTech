import React, { useCallback, useState } from "react";
import { View, StyleSheet, Pressable, Modal, ActivityIndicator, SectionList, Linking } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, shadow } from "@/src/theme";
import { AppText, Button, TextField } from "@/src/components/ui";
import { api } from "@/src/api";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/components/Toast";
import { pickAndUploadPdf, openResourceFile, UploadedFile } from "@/src/uploads";

type Res = { id: string; title: string; type: string; url?: string; description?: string; file_id?: string | null; file_name?: string | null; file_size?: number | null };

export default function Help() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isMaster } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState<Res[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Res | null>(null);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [type, setType] = useState("manual");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploaded, setUploaded] = useState<UploadedFile | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [openingId, setOpeningId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await api.getResources());
    } catch (e: any) {
      toast.show(e.message || "Error cargando recursos", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const openNew = () => {
    setEditing(null); setTitle(""); setUrl(""); setType("manual"); setDescription(""); setUploaded(null); setModalOpen(true);
  };
  const openEdit = (r: Res) => {
    setEditing(r); setTitle(r.title); setUrl(r.url || ""); setType(r.type); setDescription(r.description || "");
    setUploaded(r.file_id ? { file_id: r.file_id, file_name: r.file_name || "documento.pdf", file_size: r.file_size || 0 } : null);
    setModalOpen(true);
  };

  const uploadPdf = async () => {
    setUploading(true);
    setUploadPct(0);
    try {
      const res = await pickAndUploadPdf((p) => setUploadPct(p));
      if (res) {
        setUploaded(res);
        if (!title.trim()) setTitle(res.file_name.replace(/\.pdf$/i, ""));
        toast.show("PDF subido", "success");
      }
    } catch (e: any) {
      toast.show(e.message || "Error al subir el PDF", "error");
    } finally {
      setUploading(false);
      setUploadPct(0);
    }
  };

  const save = async () => {
    const hasUpload = type === "manual" && !!uploaded;
    if (!title.trim() || (!hasUpload && !url.trim())) {
      toast.show(type === "manual" ? "Introduce título y un enlace o sube un PDF" : "Introduce título y enlace (URL)", "error");
      return;
    }
    setSaving(true);
    try {
      const body: any = {
        title: title.trim(),
        url: hasUpload ? "" : url.trim(),
        type,
        description: description.trim(),
        file_id: hasUpload ? uploaded!.file_id : null,
        file_name: hasUpload ? uploaded!.file_name : null,
        file_size: hasUpload ? uploaded!.file_size : null,
      };
      if (editing) await api.updateResource(editing.id, body);
      else await api.createResource(body);
      toast.show(editing ? "Recurso actualizado" : "Recurso añadido", "success");
      setModalOpen(false);
      load();
    } catch (e: any) {
      toast.show(e.message || "Error al guardar", "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (r: Res) => {
    try {
      await api.deleteResource(r.id);
      setItems((prev) => prev.filter((x) => x.id !== r.id));
      toast.show("Recurso eliminado", "info");
    } catch (e: any) {
      toast.show(e.message || "Error al eliminar", "error");
    }
  };

  const open = async (r: Res) => {
    if (r.file_id) {
      setOpeningId(r.id);
      try {
        await openResourceFile(r.id, r.file_name || undefined);
      } catch (e: any) {
        toast.show(e.message || "No se pudo abrir el PDF", "error");
      } finally {
        setOpeningId(null);
      }
      return;
    }
    try {
      const ok = r.url ? await Linking.canOpenURL(r.url) : false;
      if (ok && r.url) await Linking.openURL(r.url);
      else toast.show("No se puede abrir el enlace", "error");
    } catch {
      toast.show("No se puede abrir el enlace", "error");
    }
  };

  const sections = [
    { title: "Manuales", data: items.filter((i) => i.type === "manual") },
    { title: "Vídeos", data: items.filter((i) => i.type === "video") },
  ].filter((s) => s.data.length > 0);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="help-back" onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.brandDark} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText weight="displaySemiBold" size={17} color={colors.onSurface}>
            Centro de ayuda
          </AppText>
          <AppText size={11} color={colors.muted}>
            Manuales y vídeos
          </AppText>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.brand} style={{ marginTop: spacing.xxl }} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + 100 }}
          stickySectionHeadersEnabled={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="help-buoy-outline" size={44} color={colors.muted} />
              <AppText size={14} color={colors.muted} style={{ marginTop: spacing.sm, textAlign: "center" }}>
                {isMaster ? "Aún no hay recursos. Añade manuales y vídeos con el botón +." : "Aún no hay manuales ni vídeos disponibles."}
              </AppText>
            </View>
          }
          renderSectionHeader={({ section }) => (
            <AppText weight="displaySemiBold" size={14} color={colors.brandDark} style={styles.sectionHead}>
              {section.title}
            </AppText>
          )}
          renderItem={({ item }) => (
            <Pressable testID={`resource-${item.id}`} style={styles.card} onPress={() => open(item)}>
              <View style={[styles.icon, { backgroundColor: item.type === "video" ? colors.goldSoft : colors.brandSoft }]}>
                <Ionicons name={item.type === "video" ? "play-circle" : "document-text"} size={22} color={item.type === "video" ? colors.warning : colors.brandDark} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText weight="semibold" size={15} color={colors.onSurface}>{item.title}</AppText>
                {!!item.description && <AppText size={12} color={colors.muted} numberOfLines={2}>{item.description}</AppText>}
              </View>
              {isMaster ? (
                <View style={{ flexDirection: "row", gap: spacing.sm }}>
                  <Pressable testID={`resource-edit-${item.id}`} onPress={() => openEdit(item)} hitSlop={8}>
                    <Ionicons name="create-outline" size={20} color={colors.brand} />
                  </Pressable>
                  <Pressable testID={`resource-delete-${item.id}`} onPress={() => remove(item)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={20} color={colors.danger} />
                  </Pressable>
                </View>
              ) : (
                openingId === item.id ? (
                  <ActivityIndicator size="small" color={colors.brand} />
                ) : (
                  <Ionicons name={item.file_id ? "download-outline" : "open-outline"} size={20} color={colors.muted} />
                )
              )}
            </Pressable>
          )}
        />
      )}

      {isMaster && (
        <Pressable testID="add-resource-fab" onPress={openNew} style={[styles.fab, { bottom: insets.bottom + spacing.lg }]}>
          <Ionicons name="add" size={28} color={colors.white} />
        </Pressable>
      )}

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setModalOpen(false)} />
        <KeyboardAwareScrollView bottomOffset={20} contentContainerStyle={{ flexGrow: 1, justifyContent: "flex-end" }} keyboardShouldPersistTaps="handled">
          <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
            <View style={styles.handle} />
            <AppText weight="displaySemiBold" size={18} color={colors.onSurface} style={{ marginBottom: spacing.lg }}>
              {editing ? "Editar recurso" : "Nuevo recurso"}
            </AppText>
            <View style={styles.catRow}>
              {[{ k: "manual", l: "Manual" }, { k: "video", l: "Vídeo" }].map((c) => (
                <Pressable key={c.k} testID={`resource-type-${c.k}`} onPress={() => setType(c.k)} style={[styles.catOpt, type === c.k && styles.catOptActive]}>
                  <AppText weight={type === c.k ? "semibold" : "regular"} size={14} color={type === c.k ? colors.onBrand : colors.onSurfaceSecondary}>{c.l}</AppText>
                </Pressable>
              ))}
            </View>
            <View style={{ height: spacing.md }} />
            <TextField label="Título" testID="resource-title-input" value={title} onChangeText={setTitle} placeholder="Ej: Manual ORION 2.0" />
            {type === "manual" && (
              <View style={{ marginBottom: spacing.md }}>
                <AppText size={13} weight="medium" color={colors.onSurfaceSecondary} style={{ marginBottom: 6 }}>
                  Archivo PDF
                </AppText>
                {uploaded ? (
                  <View style={styles.fileRow}>
                    <Ionicons name="document-text" size={20} color={colors.brandDark} />
                    <AppText size={13} color={colors.onSurface} style={{ flex: 1 }} numberOfLines={1}>
                      {uploaded.file_name}
                      {uploaded.file_size ? `  ·  ${(uploaded.file_size / 1024 / 1024).toFixed(1)} MB` : ""}
                    </AppText>
                    <Pressable testID="resource-remove-file" onPress={() => setUploaded(null)} hitSlop={8}>
                      <Ionicons name="close-circle" size={20} color={colors.danger} />
                    </Pressable>
                  </View>
                ) : (
                  <Pressable testID="resource-upload-pdf" onPress={uploadPdf} disabled={uploading} style={styles.uploadBtn}>
                    {uploading ? (
                      <>
                        <ActivityIndicator size="small" color={colors.brand} />
                        <AppText size={13} color={colors.brand}>{`Subiendo… ${Math.round(uploadPct * 100)}%`}</AppText>
                      </>
                    ) : (
                      <>
                        <Ionicons name="cloud-upload-outline" size={20} color={colors.brand} />
                        <AppText size={13} weight="medium" color={colors.brand}>Subir PDF desde el dispositivo</AppText>
                      </>
                    )}
                  </Pressable>
                )}
                <AppText size={11} color={colors.muted} style={{ marginTop: 4 }}>
                  {uploaded ? "Se usará el PDF subido (se ignora el enlace)." : "O introduce un enlace abajo."}
                </AppText>
              </View>
            )}
            <TextField label={type === "video" ? "Enlace del vídeo (YouTube...)" : "Enlace del manual (PDF / Drive)"} testID="resource-url-input" value={url} onChangeText={setUrl} placeholder="https://..." autoCapitalize="none" keyboardType="url" editable={!(type === "manual" && !!uploaded)} />
            <TextField label="Descripción (opcional)" value={description} onChangeText={setDescription} placeholder="Breve descripción" />
            <View style={{ height: spacing.md }} />
            <Button title={editing ? "Guardar cambios" : "Añadir"} testID="resource-save-button" onPress={save} loading={saving} />
          </View>
        </KeyboardAwareScrollView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.sm, backgroundColor: colors.surfaceCard, borderBottomWidth: 1, borderBottomColor: colors.border },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  sectionHead: { marginTop: spacing.lg, marginBottom: spacing.sm },
  card: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surfaceCard, borderRadius: radius.md, padding: spacing.lg, marginBottom: spacing.sm, ...shadow.soft },
  icon: { width: 44, height: 44, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  empty: { alignItems: "center", marginTop: spacing.xxxl, paddingHorizontal: spacing.xl },
  fab: { position: "absolute", right: spacing.lg, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center", ...shadow.card },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(15,36,56,0.4)" },
  sheet: { backgroundColor: colors.surfaceCard, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.lg },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: spacing.md },
  catRow: { flexDirection: "row", gap: spacing.sm },
  catOpt: { flex: 1, height: 46, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceInput, alignItems: "center", justifyContent: "center" },
  catOptActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  uploadBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, height: 48, borderRadius: radius.md, borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.brand, backgroundColor: colors.brandSoft },
  fileRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, height: 48, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceInput, paddingHorizontal: spacing.md },
});
