import React, { useCallback, useState } from "react";
import { View, StyleSheet, Pressable, ActivityIndicator, FlatList } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, shadow } from "@/src/theme";
import { AppText } from "@/src/components/ui";
import { api, LoadSheet } from "@/src/api";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/components/Toast";
import { buildLoadSheetHtml, exportLoadSheetPdf } from "@/src/loadSheetPdf";

export default function LoadSheets() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isMaster } = useAuth();
  const toast = useToast();
  const [sheets, setSheets] = useState<LoadSheet[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setSheets(await api.getLoadSheets());
    } catch (e: any) {
      toast.show(e.message || "Error cargando hojas de carga", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useFocusEffect(
    useCallback(() => {
      if (!isMaster) {
        router.replace("/(app)/home");
        return;
      }
      load();
    }, [isMaster, load, router]),
  );

  const exportPdf = async (s: LoadSheet) => {
    setExporting(s.id);
    try {
      await exportLoadSheetPdf(
        buildLoadSheetHtml({
          technicianName: s.technician_name,
          loadDate: s.load_date,
          destination: s.destination,
          contract: s.contract,
          contractAmount: s.contract_amount,
          paymentType: s.payment_type,
          items: s.items,
          notes: s.notes,
          createdBy: s.created_by_name,
        }),
      );
    } catch (e: any) {
      toast.show(e.message || "Error al exportar", "error");
    } finally {
      setExporting(null);
    }
  };

  const remove = async (s: LoadSheet) => {
    try {
      await api.deleteLoadSheet(s.id);
      setSheets((prev) => prev.filter((x) => x.id !== s.id));
      toast.show("Hoja de carga eliminada", "info");
    } catch (e: any) {
      toast.show(e.message || "Error al eliminar", "error");
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="load-sheets-back" onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.brandDark} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText weight="displaySemiBold" size={17} color={colors.onSurface}>
            Hoja de carga
          </AppText>
          <AppText size={12} color={colors.muted}>
            {sheets.length} hoja{sheets.length === 1 ? "" : "s"} generada{sheets.length === 1 ? "" : "s"}
          </AppText>
        </View>
        <Pressable
          testID="load-products-shortcut"
          onPress={() => router.push("/(app)/load-products")}
          style={styles.iconBtn}
          hitSlop={8}
        >
          <Ionicons name="cube-outline" size={20} color={colors.brandDark} />
          <AppText weight="semibold" size={12} color={colors.brandDark}>
            Productos
          </AppText>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.brand} style={{ marginTop: spacing.xxl }} />
      ) : (
        <FlatList
          data={sheets}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + 100 }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="clipboard-outline" size={40} color={colors.muted} />
              <AppText size={14} color={colors.muted} style={{ marginTop: spacing.sm, textAlign: "center" }}>
                Aún no hay hojas de carga. Crea la primera con el botón +.
              </AppText>
            </View>
          }
          renderItem={({ item }) => {
            const units = item.items.reduce((a, it) => a + (Number(it.qty) || 0), 0);
            return (
              <View testID={`load-sheet-card-${item.id}`} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.avatar}>
                    <Ionicons name="person" size={18} color={colors.brandDark} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppText weight="displaySemiBold" size={15} color={colors.onSurface}>
                      {item.technician_name}
                    </AppText>
                    <AppText size={12} color={colors.muted}>
                      {item.load_date}
                      {item.destination ? ` · ${item.destination}` : ""}
                    </AppText>
                  </View>
                  {!!item.payment_type && (
                    <View style={[styles.pill, { backgroundColor: item.payment_type === "contado" ? colors.brandSoft : colors.goldSoft }]}>
                      <AppText weight="semibold" size={10} color={item.payment_type === "contado" ? colors.brandDark : colors.warning}>
                        {item.payment_type.toUpperCase()}
                      </AppText>
                    </View>
                  )}
                </View>
                <View style={styles.metaRow}>
                  <Ionicons name="cube-outline" size={14} color={colors.muted} />
                  <AppText size={12} color={colors.onSurfaceSecondary}>
                    {item.items.length} referencia{item.items.length === 1 ? "" : "s"} · {units} uds
                  </AppText>
                  {!!item.contract && (
                    <>
                      <Ionicons name="document-text-outline" size={14} color={colors.muted} style={{ marginLeft: spacing.sm }} />
                      <AppText size={12} color={colors.onSurfaceSecondary}>
                        Contrato {item.contract}
                        {item.contract_amount ? ` · ${Number(item.contract_amount).toFixed(2)} €` : ""}
                      </AppText>
                    </>
                  )}
                </View>
                <View style={styles.actions}>
                  <Pressable testID={`load-sheet-export-${item.id}`} style={styles.actionBtn} onPress={() => exportPdf(item)} disabled={exporting === item.id}>
                    {exporting === item.id ? (
                      <ActivityIndicator size="small" color={colors.brand} />
                    ) : (
                      <Ionicons name="document-attach-outline" size={18} color={colors.brand} />
                    )}
                    <AppText weight="semibold" size={13} color={colors.brand}>
                      Exportar PDF
                    </AppText>
                  </Pressable>
                  <Pressable testID={`load-sheet-delete-${item.id}`} style={styles.actionBtn} onPress={() => remove(item)}>
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                    <AppText weight="semibold" size={13} color={colors.danger}>
                      Eliminar
                    </AppText>
                  </Pressable>
                </View>
              </View>
            );
          }}
        />
      )}

      <Pressable
        testID="new-load-sheet-fab"
        onPress={() => router.push("/(app)/load-sheet-new")}
        style={[styles.fab, { bottom: insets.bottom + spacing.lg }]}
      >
        <Ionicons name="add" size={28} color={colors.white} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    backgroundColor: colors.surfaceCard,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  iconBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    height: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
  },
  card: {
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.soft,
  },
  cardTop: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" },
  pill: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.pill },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: spacing.md, flexWrap: "wrap" },
  actions: { flexDirection: "row", gap: spacing.md, marginTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: spacing.sm },
  empty: { alignItems: "center", marginTop: spacing.xxxl, paddingHorizontal: spacing.lg },
  fab: {
    position: "absolute",
    right: spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
    ...shadow.card,
  },
});
