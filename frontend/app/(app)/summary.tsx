import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Modal,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, fonts, shadow } from "@/src/theme";
import { AppText, Button, TextField, Card } from "@/src/components/ui";
import { api, PriceItem } from "@/src/api";
import { useDraft, LineItem } from "@/src/context/DraftContext";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/components/Toast";
import { buildReportHtml, exportReportPdf } from "@/src/pdf";
import SignaturePad from "@/src/components/SignaturePad";
import PhotoPicker from "@/src/components/PhotoPicker";

const euro = (n: number) => `${n.toFixed(2)} €`;

export default function Summary() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const toast = useToast();
  const { template, values, reset } = useDraft();

  const [items, setItems] = useState<LineItem[]>([]);
  const [prices, setPrices] = useState<PriceItem[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [clientName, setClientName] = useState<string>("");
  const [techName, setTechName] = useState<string>("");
  const [clientSig, setClientSig] = useState<string | null>(null);
  const [techSig, setTechSig] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);
  const [payment, setPayment] = useState<string>("");
  const [paymentPhoto, setPaymentPhoto] = useState<string[]>([]);
  const [equipmentPhoto, setEquipmentPhoto] = useState<string[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [aiSummary, setAiSummary] = useState("");
  const [genSum, setGenSum] = useState(false);
  const [saving, setSaving] = useState(false);

  const generateSummary = async () => {
    if (!template) return;
    setGenSum(true);
    try {
      const res = await api.aiSummary({
        template_name: template.name,
        category: template.category,
        values,
        line_items: items.map((i) => ({ name: i.name, qty: i.qty })),
        total: subtotal,
      });
      setAiSummary(res.summary);
      toast.show("Resumen generado", "success");
    } catch (e: any) {
      toast.show(e.message || "Error al generar resumen", "error");
    } finally {
      setGenSum(false);
    }
  };

  useEffect(() => {
    if (!template) {
      router.replace("/(app)/home");
      return;
    }
    setClientName(values?.razon_social || "");
    setTechName(user?.name || "");
    api.getPrices().then(setPrices).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const subtotal = useMemo(() => items.reduce((s, i) => s + i.price * i.qty, 0), [items]);

  const addPrice = (p: PriceItem) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.name === p.name);
      if (existing) {
        return prev.map((i) => (i.id === existing.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { id: `${p.id}-${Date.now()}`, name: p.name, price: p.price, qty: 1 }];
    });
    setPickerOpen(false);
    setSearch("");
  };

  const changeQty = (id: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: Math.max(0, i.qty + delta) } : i))
        .filter((i) => i.qty > 0),
    );
  };

  const filtered = prices.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));

  const onFinish = async (exportPdf: boolean) => {
    if (!template) return;
    setSaving(true);
    try {
      const finalValues = aiSummary ? { ...values, resumen_ia: aiSummary } : values;
      const paymentMethod = payment || null;
      const payPhoto = (paymentMethod === "tarjeta" || paymentMethod === "transferencia") ? paymentPhoto[0] || null : null;
      const body = {
        template_id: template.id,
        template_name: template.name,
        category: template.category,
        values: finalValues,
        line_items: items.map((i) => ({
          name: i.name,
          price: i.price,
          qty: i.qty,
          total: i.price * i.qty,
        })),
        subtotal,
        total: subtotal,
        client_signature: clientSig,
        technician_signature: techSig,
        client_name: clientName,
        technician_name: techName,
        payment_method: paymentMethod,
        payment_photo: payPhoto,
        equipment_photo: equipmentPhoto[0] || null,
        photos,
      };
      await api.createReport(body);
      if (exportPdf) {
        const html = buildReportHtml({
          template,
          values: finalValues,
          lineItems: items,
          clientName,
          clientSignature: clientSig,
          techSignature: techSig,
          techName: techName || user?.name,
          paymentMethod,
          paymentPhoto: payPhoto,
          equipmentPhoto: equipmentPhoto[0] || null,
          photos,
        });
        await exportReportPdf(html);
      }
      toast.show("Informe guardado correctamente", "success");
      reset();
      router.replace("/(app)/home");
    } catch (e: any) {
      toast.show(e.message || "Error al guardar", "error");
    } finally {
      setSaving(false);
    }
  };

  if (!template) return null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="summary-back" onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.brandDark} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText weight="displaySemiBold" size={17} color={colors.onSurface}>
            Resumen y firma
          </AppText>
          <AppText size={12} color={colors.muted}>
            {template.name}
          </AppText>
        </View>
      </View>

      <KeyboardAwareScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + 40 }}
        bottomOffset={20}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={!signing}
      >
        {/* Pricing */}
        <Card style={{ marginBottom: spacing.lg }}>
          <View style={styles.cardHead}>
            <AppText weight="displaySemiBold" size={16} color={colors.onSurface}>
              Conceptos y precios
            </AppText>
            <Pressable
              testID="add-concept-button"
              onPress={() => setPickerOpen(true)}
              style={styles.addBtn}
            >
              <Ionicons name="add" size={18} color={colors.white} />
              <AppText weight="semibold" size={13} color={colors.white}>
                Añadir
              </AppText>
            </Pressable>
          </View>

          {items.length === 0 ? (
            <AppText size={13} color={colors.muted} style={{ marginTop: spacing.sm }}>
              Añade la revisión y los extras sustituidos para calcular el total.
            </AppText>
          ) : (
            <View style={{ marginTop: spacing.sm }}>
              {items.map((i) => (
                <View key={i.id} style={styles.lineRow} testID={`line-item-${i.id}`}>
                  <View style={{ flex: 1 }}>
                    <AppText weight="medium" size={14} color={colors.onSurface}>
                      {i.name}
                    </AppText>
                    <AppText size={12} color={colors.muted}>
                      {euro(i.price)} · {euro(i.price * i.qty)}
                    </AppText>
                  </View>
                  <View style={styles.qtyControls}>
                    <Pressable testID={`qty-minus-${i.id}`} onPress={() => changeQty(i.id, -1)} style={styles.qtyBtn}>
                      <Ionicons name="remove" size={16} color={colors.brandDark} />
                    </Pressable>
                    <AppText weight="semibold" size={14} color={colors.onSurface} style={{ minWidth: 22, textAlign: "center" }}>
                      {i.qty}
                    </AppText>
                    <Pressable testID={`qty-plus-${i.id}`} onPress={() => changeQty(i.id, 1)} style={styles.qtyBtn}>
                      <Ionicons name="add" size={16} color={colors.brandDark} />
                    </Pressable>
                  </View>
                </View>
              ))}
              <View style={styles.totalRow}>
                <AppText weight="displaySemiBold" size={15} color={colors.onSurface}>
                  TOTAL
                </AppText>
                <AppText weight="displayBold" size={20} color={colors.brand} testID="report-total">
                  {euro(subtotal)}
                </AppText>
              </View>
            </View>
          )}
        </Card>

        {/* Payment method */}
        <Card style={{ marginBottom: spacing.lg }}>
          <AppText weight="displaySemiBold" size={16} color={colors.onSurface} style={{ marginBottom: spacing.sm }}>
            Forma de pago
          </AppText>
          <View style={styles.payRow}>
            {[
              { k: "efectivo", l: "Efectivo", icon: "cash-outline" },
              { k: "tarjeta", l: "Tarjeta", icon: "card-outline" },
              { k: "transferencia", l: "Transfer.", icon: "swap-horizontal-outline" },
            ].map((opt) => {
              const active = payment === opt.k;
              return (
                <Pressable
                  key={opt.k}
                  testID={`payment-${opt.k}`}
                  onPress={() => setPayment(active ? "" : opt.k)}
                  style={[styles.payOpt, active && styles.payOptActive]}
                >
                  <Ionicons name={opt.icon as any} size={18} color={active ? colors.white : colors.brandDark} />
                  <AppText weight={active ? "semibold" : "medium"} size={13} color={active ? colors.white : colors.onSurface}>
                    {opt.l}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
          {(payment === "tarjeta" || payment === "transferencia") && (
            <View style={{ marginTop: spacing.md }}>
              <PhotoPicker
                label={payment === "tarjeta" ? "Boleta del datáfono" : "Justificante de transferencia"}
                hint={payment === "tarjeta" ? "Foto del comprobante de pago con tarjeta" : "Foto del justificante de la transferencia"}
                photos={paymentPhoto}
                onChange={setPaymentPhoto}
                single
                testID="payment-photo"
              />
            </View>
          )}
        </Card>
        <Card style={{ marginBottom: spacing.lg }}>
          <View style={styles.cardHead}>
            <AppText weight="displaySemiBold" size={16} color={colors.onSurface}>
              Resumen con IA
            </AppText>
            <Pressable testID="ai-summary-button" onPress={generateSummary} disabled={genSum} style={styles.addBtn}>
              {genSum ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Ionicons name="sparkles" size={16} color={colors.white} />
              )}
              <AppText weight="semibold" size={13} color={colors.white}>
                Generar
              </AppText>
            </Pressable>
          </View>
          {aiSummary ? (
            <TextField
              testID="ai-summary-text"
              value={aiSummary}
              onChangeText={setAiSummary}
              multiline
              numberOfLines={5}
              style={{ minHeight: 110, paddingTop: spacing.md, textAlignVertical: "top", marginTop: spacing.md, marginBottom: 0 }}
            />
          ) : (
            <AppText size={13} color={colors.muted} style={{ marginTop: spacing.sm }}>
              Genera un resumen profesional del parte para incluirlo en el PDF. Podrás editarlo.
            </AppText>
          )}
        </Card>

        {/* Photos */}
        <Card style={{ marginBottom: spacing.lg }}>
          <AppText weight="displaySemiBold" size={16} color={colors.onSurface} style={{ marginBottom: spacing.sm }}>
            Fotografías
          </AppText>
          <PhotoPicker
            label="Fotografía del equipo"
            hint="Una foto del equipo instalado"
            photos={equipmentPhoto}
            onChange={setEquipmentPhoto}
            single
            testID="equipment-photo"
          />
          <PhotoPicker
            label="Fotos de la instalación"
            hint="Hasta 8 fotos"
            photos={photos}
            onChange={setPhotos}
            max={8}
            testID="install-photos"
          />
        </Card>

        {/* Signatures */}
        <Card style={{ marginBottom: spacing.lg }}>
          <AppText weight="displaySemiBold" size={16} color={colors.onSurface} style={{ marginBottom: 4 }}>
            Firmas
          </AppText>
          <AppText size={12} color={colors.muted} style={{ marginBottom: spacing.md }}>
            Dibuje la firma con el dedo dentro del recuadro.
          </AppText>
          <SignaturePad
            label="Firma del cliente"
            value={clientSig}
            onChange={setClientSig}
            testID="client-signature"
            onBegin={() => setSigning(true)}
            onEnd={() => setSigning(false)}
          />
          <SignaturePad
            label="Firma del montador"
            value={techSig}
            onChange={setTechSig}
            testID="tech-signature"
            onBegin={() => setSigning(true)}
            onEnd={() => setSigning(false)}
          />
        </Card>

        {/* Names (after signatures) */}
        <Card>
          <AppText weight="displaySemiBold" size={16} color={colors.onSurface} style={{ marginBottom: spacing.md }}>
            Nombres
          </AppText>
          <TextField
            label="Nombre del cliente"
            testID="client-name-input"
            value={clientName}
            onChangeText={setClientName}
            placeholder="Nombre y apellidos"
          />
          <TextField
            label="Nombre del técnico"
            testID="tech-name-input"
            value={techName}
            onChangeText={setTechName}
            placeholder="Nombre y apellidos"
            style={{ marginBottom: 0 }}
          />
        </Card>

        <View style={{ height: spacing.lg }} />
        <Button
          title={saving ? "Guardando…" : "Guardar y exportar PDF"}
          testID="export-pdf-button"
          onPress={() => onFinish(true)}
          loading={saving}
          icon={<Ionicons name="document-attach-outline" size={18} color={colors.white} />}
        />
        <View style={{ height: spacing.md }} />
        <Button title="Solo guardar" variant="secondary" testID="save-only-button" onPress={() => onFinish(false)} disabled={saving} />
      </KeyboardAwareScrollView>

      {/* Price picker modal */}
      <Modal visible={pickerOpen} animationType="slide" transparent onRequestClose={() => setPickerOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setPickerOpen(false)} />
        <View style={[styles.modalSheet, { paddingBottom: insets.bottom + spacing.lg }]}>
          <View style={styles.sheetHandle} />
          <AppText weight="displaySemiBold" size={17} color={colors.onSurface} style={{ marginBottom: spacing.md }}>
            Seleccionar concepto
          </AppText>
          <TextField
            placeholder="Buscar…"
            testID="price-search-input"
            value={search}
            onChangeText={setSearch}
            style={{ marginBottom: 0 }}
          />
          <FlatList
            data={filtered}
            keyExtractor={(p) => p.id}
            style={{ marginTop: spacing.md, maxHeight: 380 }}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <AppText size={13} color={colors.muted} style={{ textAlign: "center", marginTop: spacing.lg }}>
                Sin resultados
              </AppText>
            }
            renderItem={({ item }) => (
              <Pressable testID={`price-option-${item.id}`} style={styles.priceOpt} onPress={() => addPrice(item)}>
                <View style={{ flex: 1 }}>
                  <AppText weight="medium" size={14} color={colors.onSurface}>
                    {item.name}
                  </AppText>
                  <View style={[styles.catTag, { backgroundColor: item.category === "revision" ? colors.brandSoft : colors.goldSoft }]}>
                    <AppText size={10} weight="semibold" color={item.category === "revision" ? colors.brandDark : colors.warning}>
                      {item.category === "revision" ? "Revisión" : "Extra"}
                    </AppText>
                  </View>
                </View>
                <AppText weight="semibold" size={15} color={colors.brand}>
                  {euro(item.price)}
                </AppText>
              </Pressable>
            )}
          />
        </View>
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
  cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  payRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  payOpt: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, height: 50, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surfaceInput, paddingHorizontal: 4 },
  payOptActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.brand,
    paddingHorizontal: spacing.md,
    height: 38,
    borderRadius: radius.md,
  },
  lineRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  qtyControls: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  qtyBtn: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 2,
    borderTopColor: colors.brand,
  },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(15,36,56,0.4)" },
  modalSheet: {
    backgroundColor: colors.surfaceCard,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    ...shadow.card,
  },
  sheetHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  priceOpt: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
  catTag: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.sm, marginTop: 4 },
});
