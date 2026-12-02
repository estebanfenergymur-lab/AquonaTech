import React, { useCallback, useState } from "react";
import { View, StyleSheet, Pressable, ScrollView } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius } from "@/src/theme";
import { AppText, Button, TextField, Card } from "@/src/components/ui";
import { api, LoadProduct } from "@/src/api";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/components/Toast";
import { buildLoadSheetHtml, exportLoadSheetPdf } from "@/src/loadSheetPdf";

type Tech = { id: string; name: string; role: string };

export default function LoadSheetNew() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, isMaster } = useAuth();
  const toast = useToast();

  const [techs, setTechs] = useState<Tech[]>([]);
  const [products, setProducts] = useState<LoadProduct[]>([]);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [search, setSearch] = useState("");

  const [technician, setTechnician] = useState("");
  const [date, setDate] = useState(new Date().toLocaleDateString("es-ES"));
  const [destination, setDestination] = useState("");
  const [contract, setContract] = useState("");
  const [amount, setAmount] = useState("");
  const [payType, setPayType] = useState<"contado" | "financiado" | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!isMaster) {
        router.replace("/(app)/home");
        return;
      }
      (async () => {
        try {
          const [u, p] = await Promise.all([api.getUsers(), api.getLoadProducts()]);
          setTechs((u as Tech[]).filter((x) => x.role === "TECNICO"));
          setProducts(p);
        } catch (e: any) {
          toast.show(e.message || "Error cargando datos", "error");
        }
      })();
    }, [isMaster, router, toast]),
  );

  const setProductQty = (id: string, n: number) =>
    setQty((prev) => {
      const next = { ...prev };
      if (n <= 0) delete next[id];
      else next[id] = n;
      return next;
    });

  const selected = products.filter((p) => (qty[p.id] || 0) > 0);
  const totalUnits = selected.reduce((a, p) => a + qty[p.id], 0);
  const q = search.trim().toLowerCase();
  const visible = q ? products.filter((p) => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)) : products;

  const onFinish = async (exportPdf: boolean) => {
    if (!technician.trim()) {
      toast.show("Indica el nombre del técnico", "error");
      return;
    }
    if (!date.trim()) {
      toast.show("Indica la fecha de carga", "error");
      return;
    }
    if (selected.length === 0) {
      toast.show("Selecciona al menos un producto a cargar", "error");
      return;
    }
    const amountNum = amount.trim() ? parseFloat(amount.replace(",", ".")) : null;
    if (amount.trim() && (amountNum === null || isNaN(amountNum))) {
      toast.show("Importe del contrato no válido", "error");
      return;
    }
    const items = selected.map((p) => ({ product_id: p.id, name: p.name, code: p.code, qty: qty[p.id] }));
    setSaving(true);
    try {
      const saved = await api.createLoadSheet({
        technician_name: technician.trim(),
        load_date: date.trim(),
        destination: destination.trim(),
        contract: contract.trim(),
        contract_amount: amountNum,
        payment_type: payType,
        items,
        notes: notes.trim(),
      });
      if (exportPdf) {
        await exportLoadSheetPdf(
          buildLoadSheetHtml({
            technicianName: saved.technician_name,
            loadDate: saved.load_date,
            destination: saved.destination,
            contract: saved.contract,
            contractAmount: saved.contract_amount,
            paymentType: saved.payment_type,
            items: saved.items,
            notes: saved.notes,
            createdBy: user?.name,
          }),
        );
      }
      toast.show("Hoja de carga guardada", "success");
      router.replace("/(app)/load-sheets");
    } catch (e: any) {
      toast.show(e.message || "Error al guardar", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="load-sheet-back" onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.brandDark} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText weight="displaySemiBold" size={17} color={colors.onSurface}>
            Nueva hoja de carga
          </AppText>
          <AppText size={12} color={colors.muted}>
            {selected.length} referencia{selected.length === 1 ? "" : "s"} · {totalUnits} uds
          </AppText>
        </View>
      </View>

      <KeyboardAwareScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + 40 }}
        bottomOffset={20}
        keyboardShouldPersistTaps="handled"
      >
        {/* Datos de carga */}
        <Card style={{ marginBottom: spacing.lg }}>
          <AppText weight="displaySemiBold" size={16} color={colors.onSurface} style={{ marginBottom: spacing.md }}>
            Datos de la carga
          </AppText>
          {techs.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.md }} contentContainerStyle={{ gap: spacing.sm }}>
              {techs.map((t) => {
                const active = technician === t.name;
                return (
                  <Pressable
                    key={t.id}
                    testID={`tech-chip-${t.id}`}
                    onPress={() => setTechnician(t.name)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Ionicons name="person-outline" size={14} color={active ? colors.onBrand : colors.brandDark} />
                    <AppText weight={active ? "semibold" : "regular"} size={13} color={active ? colors.onBrand : colors.brandDark}>
                      {t.name}
                    </AppText>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
          <TextField label="Nombre del técnico" testID="load-sheet-technician" value={technician} onChangeText={setTechnician} placeholder="Nombre y apellidos" />
          <TextField label="Fecha de carga" testID="load-sheet-date" value={date} onChangeText={setDate} placeholder="dd/mm/aaaa" />
          <TextField label="Destino" testID="load-sheet-destination" value={destination} onChangeText={setDestination} placeholder="Población / ruta / cliente" style={{ marginBottom: 0 }} />
        </Card>

        {/* Contrato */}
        <Card style={{ marginBottom: spacing.lg }}>
          <AppText weight="displaySemiBold" size={16} color={colors.onSurface} style={{ marginBottom: 4 }}>
            Contrato
          </AppText>
          <AppText size={12} color={colors.muted} style={{ marginBottom: spacing.md }}>
            Opcional. Indica el contrato asociado a esta carga.
          </AppText>
          <TextField label="Nº de contrato" testID="load-sheet-contract" value={contract} onChangeText={setContract} placeholder="Ej: C-2026-0154" autoCapitalize="characters" />
          <TextField
            label="Importe del contrato (€)"
            testID="load-sheet-amount"
            value={amount}
            onChangeText={setAmount}
            placeholder="0.00"
            keyboardType="decimal-pad"
          />
          <AppText weight="medium" size={13} color={colors.onSurfaceSecondary} style={{ marginBottom: spacing.sm }}>
            Forma de pago
          </AppText>
          <View style={styles.payRow}>
            {[
              { k: "contado" as const, l: "Contado", icon: "cash-outline" },
              { k: "financiado" as const, l: "Financiado", icon: "calendar-outline" },
            ].map((o) => {
              const active = payType === o.k;
              return (
                <Pressable
                  key={o.k}
                  testID={`load-sheet-pay-${o.k}`}
                  onPress={() => setPayType(active ? null : o.k)}
                  style={[styles.payOpt, active && styles.payOptActive]}
                >
                  <Ionicons name={o.icon as any} size={18} color={active ? colors.onBrand : colors.onSurfaceSecondary} />
                  <AppText weight={active ? "semibold" : "regular"} size={14} color={active ? colors.onBrand : colors.onSurfaceSecondary}>
                    {o.l}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </Card>

        {/* Productos */}
        <Card style={{ marginBottom: spacing.lg }}>
          <View style={styles.cardHead}>
            <AppText weight="displaySemiBold" size={16} color={colors.onSurface}>
              Productos a cargar
            </AppText>
            <Pressable testID="load-sheet-manage-products" onPress={() => router.push("/(app)/load-products")} hitSlop={8}>
              <AppText weight="semibold" size={13} color={colors.brand}>
                Gestionar
              </AppText>
            </Pressable>
          </View>
          {products.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="cube-outline" size={28} color={colors.muted} />
              <AppText size={13} color={colors.muted} style={{ textAlign: "center", marginTop: spacing.xs }}>
                No hay productos en el catálogo. Pulsa “Gestionar” para añadirlos con nombre y código.
              </AppText>
            </View>
          ) : (
            <>
              <TextField
                testID="load-sheet-product-search"
                value={search}
                onChangeText={setSearch}
                placeholder="Buscar producto o código"
                autoCapitalize="none"
                style={{ marginTop: spacing.sm }}
              />
              {visible.map((p) => {
                const n = qty[p.id] || 0;
                return (
                  <View key={p.id} testID={`load-sheet-product-${p.id}`} style={[styles.prodRow, n > 0 && styles.prodRowActive]}>
                    <View style={{ flex: 1 }}>
                      <AppText weight="medium" size={14} color={colors.onSurface}>
                        {p.name}
                      </AppText>
                      <AppText size={11} color={colors.muted}>
                        {p.code}
                      </AppText>
                    </View>
                    <View style={styles.stepper}>
                      <Pressable testID={`load-sheet-dec-${p.id}`} onPress={() => setProductQty(p.id, n - 1)} style={styles.stepBtn} hitSlop={6}>
                        <Ionicons name="remove" size={18} color={n > 0 ? colors.brandDark : colors.muted} />
                      </Pressable>
                      <AppText weight="semibold" size={15} color={n > 0 ? colors.brandDark : colors.muted} style={{ minWidth: 24, textAlign: "center" }}>
                        {n}
                      </AppText>
                      <Pressable testID={`load-sheet-inc-${p.id}`} onPress={() => setProductQty(p.id, n + 1)} style={styles.stepBtn} hitSlop={6}>
                        <Ionicons name="add" size={18} color={colors.brandDark} />
                      </Pressable>
                    </View>
                  </View>
                );
              })}
              {visible.length === 0 && (
                <AppText size={13} color={colors.muted} style={{ textAlign: "center", marginTop: spacing.md }}>
                  Sin resultados para “{search}”
                </AppText>
              )}
            </>
          )}
        </Card>

        <Card>
          <TextField
            label="Observaciones"
            testID="load-sheet-notes"
            value={notes}
            onChangeText={setNotes}
            placeholder="Notas para el técnico o almacén"
            multiline
            style={{ minHeight: 80, paddingTop: spacing.md }}
          />
        </Card>

        <View style={{ height: spacing.lg }} />
        <Button
          title={saving ? "Guardando…" : "Generar hoja de carga (PDF)"}
          testID="load-sheet-export-button"
          onPress={() => onFinish(true)}
          loading={saving}
          icon={<Ionicons name="document-attach-outline" size={18} color={colors.white} />}
        />
        <View style={{ height: spacing.md }} />
        <Button title="Solo guardar" variant="secondary" testID="load-sheet-save-button" onPress={() => onFinish(false)} disabled={saving} />
      </KeyboardAwareScrollView>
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
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.brandSoft,
  },
  chipActive: { backgroundColor: colors.brand },
  payRow: { flexDirection: "row", gap: spacing.sm },
  payOpt: {
    flex: 1,
    flexDirection: "row",
    gap: spacing.sm,
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceInput,
    alignItems: "center",
    justifyContent: "center",
  },
  payOptActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  emptyBox: { alignItems: "center", paddingVertical: spacing.lg, paddingHorizontal: spacing.md },
  prodRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    marginBottom: 4,
  },
  prodRowActive: { backgroundColor: colors.brandSoft },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.surfaceInput,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 4,
  },
  stepBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
});
