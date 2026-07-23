import React, { useCallback, useState } from "react";
import { View, StyleSheet, Pressable, ActivityIndicator, FlatList, RefreshControl, Modal } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { storage } from "@/src/utils/storage";
import { colors, spacing, radius, fonts, shadow } from "@/src/theme";
import { AppText, Button, TextField } from "@/src/components/ui";
import { api } from "@/src/api";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/components/Toast";
import { buildReportHtml, exportReportPdf, getReportPdfBase64 } from "@/src/pdf";
import { buildRecogidaHtml, exportRecogidaPdf } from "@/src/recogidaPdf";

const euro = (n: number) => `${n.toFixed(2)} €`;

export default function Reports() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isMaster } = useAuth();
  const toast = useToast();
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [infogesOn, setInfogesOn] = useState(false);
  const [credModal, setCredModal] = useState(false);
  const [credUser, setCredUser] = useState("");
  const [credPass, setCredPass] = useState("");
  const [target, setTarget] = useState<any>(null);
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      setReports(await api.getReports());
      try {
        const st = await api.integrationsStatus();
        setInfogesOn(!!st.infoges);
      } catch {}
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
      if (r.category === "recogida") {
        const html = buildRecogidaHtml({
          clienteNombre: r.client_name,
          dni: r.values?.dni,
          fecha: r.values?.fecha,
          items: r.values?.items || [],
          clientSignature: r.client_signature,
        });
        await exportRecogidaPdf(html);
        return;
      }
      const template = await api.getTemplate(r.template_id);
      const html = buildReportHtml({
        template,
        values: r.values,
        lineItems: (r.line_items || []).map((i: any, idx: number) => ({ id: String(idx), ...i })),
        clientName: r.client_name,
        clientSignature: r.client_signature,
        techSignature: r.technician_signature,
        techName: r.technician_name || r.created_by_name,
        paymentMethod: r.payment_method,
        paymentPhoto: r.payment_photo || r.datafono_photo,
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

  const openInfoges = async (r: any) => {
    if (!infogesOn) {
      // No REST API available yet: guide the technician to upload via the web intranet.
      router.push("/(app)/intranet");
      return;
    }
    const savedUser = await storage.secureGet<string>("infoges_user", "");
    setCredUser(savedUser || "");
    setCredPass("");
    setTarget(r);
    setCredModal(true);
  };

  const doSendInfoges = async () => {
    if (!credUser.trim() || !credPass) {
      toast.show("Introduce usuario y contraseña de Infoges-c", "error");
      return;
    }
    setSending(true);
    try {
      const template = await api.getTemplate(target.template_id);
      const html = buildReportHtml({
        template,
        values: target.values,
        lineItems: (target.line_items || []).map((i: any, idx: number) => ({ id: String(idx), ...i })),
        clientName: target.client_name,
        clientSignature: target.client_signature,
        techSignature: target.technician_signature,
        techName: target.technician_name || target.created_by_name,
        paymentMethod: target.payment_method,
        paymentPhoto: target.payment_photo || target.datafono_photo,
        equipmentPhoto: target.equipment_photo,
        photos: target.photos || [],
      });
      const pdf_base64 = await getReportPdfBase64(html);
      await api.sendInfoges(target.id, { pdf_base64, username: credUser.trim(), password: credPass });
      await storage.secureSet("infoges_user", credUser.trim());
      toast.show("Parte enviado a Infoges-c", "success");
      setCredModal(false);
      load();
    } catch (e: any) {
      toast.show(e.message || "Error al enviar a Infoges-c", "error");
    } finally {
      setSending(false);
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
                <View style={[styles.tag, { backgroundColor: item.category === "instalaciones" ? colors.brandSoft : colors.goldSoft }]}>
                  <AppText size={10} weight="semibold" color={item.category === "instalaciones" ? colors.brandDark : colors.warning}>
                    {item.category === "revisiones" ? "REVISIÓN" : item.category === "ecofrog" ? "ECOFROG" : item.category === "recogida" ? "RECOGIDA" : "INSTALACIÓN"}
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
              <Pressable testID={`report-infoges-${item.id}`} style={styles.infogesBtn} onPress={() => openInfoges(item)}>
                <Ionicons
                  name={item.infoges_uploaded ? "cloud-done-outline" : "globe-outline"}
                  size={18}
                  color={item.infoges_uploaded ? colors.success : colors.brandDark}
                />
                <AppText weight="semibold" size={13} color={item.infoges_uploaded ? colors.success : colors.brandDark}>
                  {item.infoges_uploaded ? "Enviado a Infoges-c" : infogesOn ? "Enviar a Infoges-c" : "Subir a intranet Siglhogar"}
                </AppText>
              </Pressable>
            </View>
          )}
        />
      )}

      <Modal visible={credModal} transparent animationType="slide" onRequestClose={() => setCredModal(false)}>
        <Pressable style={styles.backdrop} onPress={() => setCredModal(false)} />
        <KeyboardAwareScrollView bottomOffset={20} contentContainerStyle={{ flexGrow: 1, justifyContent: "flex-end" }} keyboardShouldPersistTaps="handled">
          <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
            <View style={styles.handle} />
            <AppText weight="displaySemiBold" size={18} color={colors.onSurface}>
              Enviar a Infoges-c
            </AppText>
            <AppText size={13} color={colors.muted} style={{ marginBottom: spacing.lg, marginTop: 4 }}>
              Identifícate con tu usuario de Infoges-c para subir el parte.
            </AppText>
            <TextField label="Usuario" testID="infoges-user-input" value={credUser} onChangeText={setCredUser} autoCapitalize="none" placeholder="usuario técnico" />
            <TextField label="Contraseña" testID="infoges-pass-input" value={credPass} onChangeText={setCredPass} secureTextEntry placeholder="••••••" />
            <View style={{ height: spacing.md }} />
            <Button title="Subir parte" testID="infoges-send-button" onPress={doSendInfoges} loading={sending} icon={<Ionicons name="cloud-upload-outline" size={18} color={colors.white} />} />
          </View>
        </KeyboardAwareScrollView>
      </Modal>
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
  infogesBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceTertiary,
  },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(15,36,56,0.4)" },
  sheet: {
    backgroundColor: colors.surfaceCard,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
  },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: spacing.md },
});
