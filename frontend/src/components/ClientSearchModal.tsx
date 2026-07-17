import React, { useState } from "react";
import { View, StyleSheet, Pressable, Modal, FlatList, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, shadow } from "@/src/theme";
import { AppText, Button, TextField } from "@/src/components/ui";
import { api } from "@/src/api";
import { useToast } from "@/src/components/Toast";

export type Client = {
  id: string;
  nombre: string;
  apellido: string;
  poblacion: string;
  direccion: string;
  telefono: string;
  tipo: string;
  n_cliente: string;
  n_contrato: string;
  source: string;
};

export default function ClientSearchModal({
  visible,
  onClose,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  onSelect: (c: Client) => void;
}) {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [newClient, setNewClient] = useState<any>({ nombre: "", apellido: "", poblacion: "", direccion: "", telefono: "", tipo: "contado", n_cliente: "", n_contrato: "" });
  const [saving, setSaving] = useState(false);

  const doSearch = async (text: string) => {
    setQ(text);
    if (text.trim().length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      setResults(await api.searchClients(text.trim()));
    } catch (e: any) {
      toast.show(e.message || "Error buscando", "error");
    } finally {
      setLoading(false);
    }
  };

  const saveNew = async () => {
    if (!newClient.nombre.trim()) {
      toast.show("Introduce al menos el nombre", "error");
      return;
    }
    setSaving(true);
    try {
      const created = await api.createClient(newClient);
      toast.show("Cliente añadido", "success");
      setAddOpen(false);
      onSelect(created);
    } catch (e: any) {
      toast.show(e.message || "Error al guardar", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
        <View style={styles.handle} />
        {addOpen ? (
          <KeyboardAwareScrollView bottomOffset={20} keyboardShouldPersistTaps="handled" style={{ maxHeight: 520 }}>
            <AppText weight="displaySemiBold" size={17} color={colors.onSurface} style={{ marginBottom: spacing.md }}>
              Nuevo cliente
            </AppText>
            <TextField label="Nombre" testID="client-new-nombre" value={newClient.nombre} onChangeText={(v) => setNewClient((p: any) => ({ ...p, nombre: v }))} />
            <TextField label="Apellidos" testID="client-new-apellido" value={newClient.apellido} onChangeText={(v) => setNewClient((p: any) => ({ ...p, apellido: v }))} />
            <TextField label="Dirección" value={newClient.direccion} onChangeText={(v) => setNewClient((p: any) => ({ ...p, direccion: v }))} />
            <TextField label="Población" value={newClient.poblacion} onChangeText={(v) => setNewClient((p: any) => ({ ...p, poblacion: v }))} />
            <TextField label="Teléfono" value={newClient.telefono} keyboardType="phone-pad" onChangeText={(v) => setNewClient((p: any) => ({ ...p, telefono: v }))} />
            <TextField label="Nº contrato" value={newClient.n_contrato} onChangeText={(v) => setNewClient((p: any) => ({ ...p, n_contrato: v }))} />
            <AppText weight="medium" size={13} color={colors.onSurfaceSecondary} style={{ marginBottom: spacing.sm }}>
              Tipo
            </AppText>
            <View style={styles.tipoRow}>
              {[{ k: "financiado", l: "Financiado" }, { k: "contado", l: "Contado" }].map((t) => (
                <Pressable key={t.k} onPress={() => setNewClient((p: any) => ({ ...p, tipo: t.k }))} style={[styles.tipoOpt, newClient.tipo === t.k && styles.tipoActive]}>
                  <AppText weight={newClient.tipo === t.k ? "semibold" : "regular"} size={14} color={newClient.tipo === t.k ? colors.onBrand : colors.onSurfaceSecondary}>
                    {t.l}
                  </AppText>
                </Pressable>
              ))}
            </View>
            <View style={{ height: spacing.lg }} />
            <Button title="Guardar y usar" testID="client-new-save" onPress={saveNew} loading={saving} />
            <View style={{ height: spacing.sm }} />
            <Button title="Cancelar" variant="ghost" onPress={() => setAddOpen(false)} />
          </KeyboardAwareScrollView>
        ) : (
          <>
            <AppText weight="displaySemiBold" size={17} color={colors.onSurface} style={{ marginBottom: spacing.md }}>
              Buscar cliente
            </AppText>
            <TextField placeholder="Nombre, nº cliente o contrato…" testID="client-search-input" value={q} onChangeText={doSearch} autoFocus style={{ marginBottom: 0 }} />
            {loading && <ActivityIndicator color={colors.brand} style={{ marginTop: spacing.md }} />}
            <FlatList
              data={results}
              keyExtractor={(c) => c.id}
              style={{ marginTop: spacing.md, maxHeight: 340 }}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                !loading && q.length >= 2 ? (
                  <AppText size={13} color={colors.muted} style={{ textAlign: "center", marginTop: spacing.md }}>
                    Sin resultados
                  </AppText>
                ) : null
              }
              renderItem={({ item }) => (
                <Pressable testID={`client-result-${item.id}`} style={styles.result} onPress={() => onSelect(item)}>
                  <View style={{ flex: 1 }}>
                    <AppText weight="medium" size={15} color={colors.onSurface}>
                      {item.nombre} {item.apellido}
                    </AppText>
                    <AppText size={12} color={colors.muted}>
                      {[item.poblacion, item.n_contrato].filter(Boolean).join(" · ")}
                    </AppText>
                  </View>
                  <View style={[styles.tag, { backgroundColor: item.tipo === "financiado" ? colors.goldSoft : colors.brandSoft }]}>
                    <AppText size={10} weight="semibold" color={item.tipo === "financiado" ? colors.warning : colors.brandDark}>
                      {item.tipo === "financiado" ? "FINANCIADO" : "CONTADO"}
                    </AppText>
                  </View>
                </Pressable>
              )}
            />
            <View style={{ height: spacing.sm }} />
            <Button
              title="+ Nuevo cliente"
              variant="secondary"
              testID="client-add-button"
              onPress={() => setAddOpen(true)}
            />
          </>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    ...shadow.card,
  },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: spacing.md },
  result: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
  tipoRow: { flexDirection: "row", gap: spacing.sm },
  tipoOpt: { flex: 1, height: 46, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceInput, alignItems: "center", justifyContent: "center" },
  tipoActive: { backgroundColor: colors.brand, borderColor: colors.brand },
});
