import React, { useState } from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, shadow } from "@/src/theme";
import { AppText, Button, TextField, Card } from "@/src/components/ui";
import { api } from "@/src/api";
import { useToast } from "@/src/components/Toast";
import SignaturePad from "@/src/components/SignaturePad";
import ClientSearchModal, { Client } from "@/src/components/ClientSearchModal";
import { buildRecogidaHtml, exportRecogidaPdf } from "@/src/recogidaPdf";

export default function Recogida() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const [nombre, setNombre] = useState("");
  const [dni, setDni] = useState("");
  const [fecha, setFecha] = useState(new Date().toLocaleDateString("es-ES"));
  const [items, setItems] = useState<string[]>(["", "", "", ""]);
  const [sig, setSig] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);
  const [clientModal, setClientModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const setItem = (i: number, v: string) =>
    setItems((prev) => prev.map((it, idx) => (idx === i ? v : it)));
  const addItem = () => setItems((prev) => [...prev, ""]);
  const removeItem = (i: number) => setItems((prev) => prev.filter((_, idx) => idx !== i));

  const onSelectClient = (c: Client) => {
    setNombre(`${c.nombre} ${c.apellido}`.trim());
    setClientModal(false);
    toast.show(`Cliente cargado: ${c.nombre}`, "success");
  };

  const onFinish = async (exportPdf: boolean) => {
    const cleanItems = items.map((i) => i.trim()).filter((i) => i !== "");
    if (!nombre.trim()) {
      toast.show("Introduce el nombre del cliente solicitante", "error");
      return;
    }
    if (cleanItems.length === 0) {
      toast.show("Añade al menos un producto a recoger", "error");
      return;
    }
    setSaving(true);
    try {
      await api.createReport({
        template_id: "recogida_enseres",
        template_name: "Recogida de enseres",
        category: "recogida",
        values: { dni: dni.trim(), fecha: fecha.trim(), items: cleanItems },
        line_items: [],
        subtotal: 0,
        total: 0,
        client_name: nombre.trim(),
        client_signature: sig,
      });
      if (exportPdf) {
        const html = buildRecogidaHtml({
          clienteNombre: nombre.trim(),
          dni: dni.trim(),
          fecha: fecha.trim(),
          items: cleanItems,
          clientSignature: sig,
        });
        await exportRecogidaPdf(html);
      }
      toast.show("Parte de recogida guardado", "success");
      router.replace("/(app)/home");
    } catch (e: any) {
      toast.show(e.message || "Error al guardar", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="recogida-back" onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.brandDark} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText weight="displaySemiBold" size={17} color={colors.onSurface}>
            Recogida de enseres
          </AppText>
          <AppText size={12} color={colors.muted}>
            Servicio gratuito · Grupo Siglhogar
          </AppText>
        </View>
      </View>

      <KeyboardAwareScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + 40 }}
        bottomOffset={20}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={!signing}
      >
        <Pressable testID="recogida-search-client" style={styles.clientBtn} onPress={() => setClientModal(true)}>
          <Ionicons name="search" size={18} color={colors.brand} />
          <View style={{ flex: 1 }}>
            <AppText weight="semibold" size={14} color={colors.brandDark}>
              Buscar cliente
            </AppText>
            <AppText size={11} color={colors.muted}>
              Autocompletar nombre desde la base de datos
            </AppText>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>

        {/* Productos */}
        <Card style={{ marginBottom: spacing.lg }}>
          <View style={styles.cardHead}>
            <AppText weight="displaySemiBold" size={16} color={colors.onSurface}>
              Productos a recoger
            </AppText>
            <Pressable testID="recogida-add-item" onPress={addItem} style={styles.addBtn}>
              <Ionicons name="add" size={18} color={colors.white} />
              <AppText weight="semibold" size={13} color={colors.white}>Añadir</AppText>
            </Pressable>
          </View>
          <View style={{ marginTop: spacing.sm }}>
            {items.map((it, i) => (
              <View key={i} style={styles.itemRow}>
                <View style={styles.itemNum}>
                  <AppText weight="semibold" size={13} color={colors.brandDark}>{i + 1}º</AppText>
                </View>
                <TextField
                  testID={`recogida-item-${i}`}
                  value={it}
                  onChangeText={(v) => setItem(i, v)}
                  placeholder="Descripción del enser"
                  style={{ flex: 1, marginBottom: 0 }}
                />
                {items.length > 1 && (
                  <Pressable testID={`recogida-remove-${i}`} onPress={() => removeItem(i)} hitSlop={8} style={styles.rmBtn}>
                    <Ionicons name="close-circle" size={22} color={colors.danger} />
                  </Pressable>
                )}
              </View>
            ))}
          </View>
        </Card>

        {/* Datos del cliente */}
        <Card style={{ marginBottom: spacing.lg }}>
          <AppText weight="displaySemiBold" size={16} color={colors.onSurface} style={{ marginBottom: spacing.md }}>
            Datos del cliente solicitante
          </AppText>
          <TextField label="Nombre cliente solicitante" testID="recogida-nombre" value={nombre} onChangeText={setNombre} placeholder="Nombre y apellidos" />
          <TextField label="D.N.I. cliente solicitante" testID="recogida-dni" value={dni} onChangeText={setDni} placeholder="00000000X" autoCapitalize="characters" />
          <TextField label="Fecha solicitud recogida" testID="recogida-fecha" value={fecha} onChangeText={setFecha} placeholder="dd/mm/aaaa" style={{ marginBottom: 0 }} />
        </Card>

        {/* Firma */}
        <Card>
          <AppText weight="displaySemiBold" size={16} color={colors.onSurface} style={{ marginBottom: 4 }}>
            Firma
          </AppText>
          <AppText size={12} color={colors.muted} style={{ marginBottom: spacing.md }}>
            Dibuje la firma del cliente dentro del recuadro.
          </AppText>
          <SignaturePad
            label="Firma cliente solicitante"
            value={sig}
            onChange={setSig}
            testID="recogida-signature"
            onBegin={() => setSigning(true)}
            onEnd={() => setSigning(false)}
          />
        </Card>

        <View style={{ height: spacing.lg }} />
        <Button
          title={saving ? "Guardando…" : "Guardar y exportar PDF"}
          testID="recogida-export-button"
          onPress={() => onFinish(true)}
          loading={saving}
          icon={<Ionicons name="document-attach-outline" size={18} color={colors.white} />}
        />
        <View style={{ height: spacing.md }} />
        <Button title="Solo guardar" variant="secondary" testID="recogida-save-button" onPress={() => onFinish(false)} disabled={saving} />
      </KeyboardAwareScrollView>

      <ClientSearchModal visible={clientModal} onClose={() => setClientModal(false)} onSelect={onSelectClient} />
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
  clientBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.brandSoft,
    padding: spacing.md,
    marginBottom: spacing.lg,
    ...shadow.soft,
  },
  cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.brand,
    paddingHorizontal: spacing.md,
    height: 38,
    borderRadius: radius.md,
  },
  itemRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.sm },
  itemNum: { width: 34, height: 34, borderRadius: radius.sm, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" },
  rmBtn: { width: 28, alignItems: "center" },
});
