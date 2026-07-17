import React, { useState } from "react";
import { View, StyleSheet, Pressable, Modal, FlatList, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing, radius, shadow } from "@/src/theme";
import { AppText, TextField } from "@/src/components/ui";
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

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
        <View style={styles.handle} />
        <AppText weight="displaySemiBold" size={17} color={colors.onSurface} style={{ marginBottom: spacing.md }}>
          Buscar cliente
        </AppText>
        <TextField
          placeholder="Nombre, nº cliente o contrato…"
          testID="client-search-input"
          value={q}
          onChangeText={doSearch}
          autoFocus
          style={{ marginBottom: 0 }}
        />
        {loading && <ActivityIndicator color={colors.brand} style={{ marginTop: spacing.md }} />}
        <FlatList
          data={results}
          keyExtractor={(c) => c.id}
          style={{ marginTop: spacing.md, maxHeight: 380 }}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            !loading && q.length >= 2 ? (
              <AppText size={13} color={colors.muted} style={{ textAlign: "center", marginTop: spacing.md }}>
                Sin resultados. Contacta con administración si el cliente no aparece.
              </AppText>
            ) : (
              <AppText size={13} color={colors.muted} style={{ textAlign: "center", marginTop: spacing.md }}>
                Escribe al menos 2 caracteres para buscar.
              </AppText>
            )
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
});
