import React, { useCallback, useState } from "react";
import { View, StyleSheet, Pressable, ActivityIndicator, FlatList, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, fonts, shadow } from "@/src/theme";
import { AppText } from "@/src/components/ui";
import { api } from "@/src/api";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/components/Toast";
import { buildReportHtml, exportReportPdf } from "@/src/pdf";

const euro = (n: number) => `${n.toFixed(2)} €`;

export default function Reports() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isMaster } = useAuth();
  const toast = useToast();
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setReports(await api.getReports());
    } catch (e: any) {
      toast.show(e.message || "Error cargando informes", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const exportOne = async (r: any) => {
    setBusyId(r.id);
    try {
      const template = await api.getTemplate(r.template_id);
      const html = buildReportHtml({
        template,
        values: r.values,
        lineItems: (r.line_items || []).map((i: any, idx: number) => ({ id: String(idx), ...i })),
        clientName: r.client_name,
        clientSignature: r.client_signature,
        techSignature: r.technician_signature,
        techName: r.created_by_name,
        equipmentPhoto: r.equipment_photo,
        photos: r.photos || [],
      });
      await exportReportPdf(html);
    } catch (e: any) {
      toast.show(e.message || "Error al exportar", "error");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (r: any) => {
    try {
      await api.deleteReport(r.id);
      setReports((prev) => prev.filter((x) => x.id !== r.id));
      toast.show("Informe eliminado", "info");
    } catch (e: any) {
      toast.show(e.message || "Error al eliminar", "error");
    }
  };

  const fmtDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" });
    } catch {
      return "";
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="reports-back" onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.brandDark} />
        </Pressable>
        <AppText weight="displaySemiBold" size={17} color={colors.onSurface} style={{ flex: 1 }}>
          {isMaster ? "Todos los informes" : "Mis informes"}
        </AppText>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.brand} style={{ marginTop: spacing.xxl }} />
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xxl }}
          refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.brand} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="folder-open-outline" size={44} color={colors.muted} />
              <AppText size={14} color={colors.muted} style={{ marginTop: spacing.sm }}>
                Aún no hay informes guardados.
              </AppText>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.card} testID={`report-card-${item.id}`}>
              <View style={styles.cardTop}>
                <View style={[styles.tag, { backgroundColor: item.category === "revisiones" ? colors.goldSoft : colors.brandSoft }]}>
                  <AppText size={10} weight="semibold" color={item.category === "revisiones" ? colors.warning : colors.brandDark}>
                    {item.category === "revisiones" ? "REVISIÓN" : "INSTALACIÓN"}
                  </AppText>
                </View>
                <AppText size={12} color={colors.muted}>
                  {fmtDate(item.created_at)}
                </AppText>
              </View>
              <AppText weight="displaySemiBold" size={16} color={colors.onSurface} style={{ marginTop: spacing.xs }}>
                {item.template_name}
              </AppText>
              <AppText size={13} color={colors.onSurfaceSecondary}>
                {item.client_name || "Sin cliente"}
                {item.total ? ` · ${euro(item.total)}` : ""}
              </AppText>
              {isMaster && (
                <AppText size={11} color={colors.muted} style={{ marginTop: 2 }}>
                  Técnico: {item.created_by_name}
                </AppText>
              )}
              <View style={styles.cardActions}>
                <Pressable testID={`report-export-${item.id}`} style={styles.actionBtn} onPress={() => exportOne(item)} disabled={busyId === item.id}>
                  {busyId === item.id ? (
                    <ActivityIndicator size="small" color={colors.brand} />
                  ) : (
                    <>
                      <Ionicons name="download-outline" size={18} color={colors.brand} />
                      <AppText weight="medium" size={13} color={colors.brand}>
                        Exportar PDF
                      </AppText>
                    </>
                  )}
                </Pressable>
                <Pressable testID={`report-delete-${item.id}`} style={styles.actionBtn} onPress={() => remove(item)}>
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  <AppText weight="medium" size={13} color={colors.danger}>
                    Eliminar
                  </AppText>
                </Pressable>
              </View>
            </View>
          )}
        />
      )}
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
  empty: { alignItems: "center", marginTop: spacing.xxxl },
  card: {
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadow.soft,
  },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
  cardActions: {
    flexDirection: "row",
    gap: spacing.lg,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
});
