import React, { useCallback, useState } from "react";
import { View, StyleSheet, Pressable, Modal, ActivityIndicator, FlatList } from "react-native";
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

type Task = { id: string; label: string; order: number };

export default function EcofrogTasks() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isMaster } = useAuth();
  const toast = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [label, setLabel] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setTasks(await api.getEcofrogTasks());
    } catch (e: any) {
      toast.show(e.message || "Error cargando tareas", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useFocusEffect(useCallback(() => {
    if (!isMaster) { router.replace("/(app)/home"); return; }
    load();
  }, [isMaster, load, router]));

  const openNew = () => { setEditing(null); setLabel(""); setModalOpen(true); };
  const openEdit = (t: Task) => { setEditing(t); setLabel(t.label); setModalOpen(true); };

  const save = async () => {
    if (!label.trim()) { toast.show("Introduce el nombre de la tarea", "error"); return; }
    setSaving(true);
    try {
      if (editing) await api.updateEcofrogTask(editing.id, { label: label.trim() });
      else await api.createEcofrogTask({ label: label.trim() });
      toast.show(editing ? "Tarea actualizada" : "Tarea añadida", "success");
      setModalOpen(false);
      load();
    } catch (e: any) {
      toast.show(e.message || "Error al guardar", "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (t: Task) => {
    try {
      await api.deleteEcofrogTask(t.id);
      setTasks((prev) => prev.filter((x) => x.id !== t.id));
      toast.show("Tarea eliminada", "info");
    } catch (e: any) {
      toast.show(e.message || "Error al eliminar", "error");
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="tasks-back" onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.brandDark} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText weight="displaySemiBold" size={17} color={colors.onSurface}>Tareas Ecofrog</AppText>
          <AppText size={11} color={colors.muted}>Operaciones de mantenimiento</AppText>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.brand} style={{ marginTop: spacing.xxl }} />
      ) : (
        <FlatList
          data={tasks}
          keyExtractor={(t) => t.id}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + 100 }}
          renderItem={({ item, index }) => (
            <Pressable testID={`task-row-${item.id}`} style={styles.row} onPress={() => openEdit(item)}>
              <View style={styles.num}><AppText weight="semibold" size={13} color={colors.brandDark}>{index + 1}</AppText></View>
              <AppText size={15} color={colors.onSurface} style={{ flex: 1 }}>{item.label}</AppText>
              <Pressable testID={`task-delete-${item.id}`} onPress={() => remove(item)} hitSlop={8}>
                <Ionicons name="trash-outline" size={20} color={colors.danger} />
              </Pressable>
            </Pressable>
          )}
        />
      )}

      <Pressable testID="add-task-fab" onPress={openNew} style={[styles.fab, { bottom: insets.bottom + spacing.lg }]}>
        <Ionicons name="add" size={28} color={colors.white} />
      </Pressable>

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setModalOpen(false)} />
        <KeyboardAwareScrollView bottomOffset={20} contentContainerStyle={{ flexGrow: 1, justifyContent: "flex-end" }} keyboardShouldPersistTaps="handled">
          <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
            <View style={styles.handle} />
            <AppText weight="displaySemiBold" size={18} color={colors.onSurface} style={{ marginBottom: spacing.lg }}>
              {editing ? "Editar tarea" : "Nueva tarea"}
            </AppText>
            <TextField label="Nombre de la tarea" testID="task-label-input" value={label} onChangeText={setLabel} placeholder="Ej: Limpieza de filtro" />
            <View style={{ height: spacing.md }} />
            <Button title={editing ? "Guardar cambios" : "Añadir"} testID="task-save-button" onPress={save} loading={saving} />
          </View>
        </KeyboardAwareScrollView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.sm, backgroundColor: colors.surfaceCard, borderBottomWidth: 1, borderBottomColor: colors.border },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: colors.surfaceCard, borderRadius: radius.md, padding: spacing.lg, marginBottom: spacing.sm, ...shadow.soft },
  num: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" },
  fab: { position: "absolute", right: spacing.lg, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center", ...shadow.card },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(15,36,56,0.4)" },
  sheet: { backgroundColor: colors.surfaceCard, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.lg },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: spacing.md },
});
