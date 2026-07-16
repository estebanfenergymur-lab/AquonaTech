import React, { useCallback, useState } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Modal,
  ActivityIndicator,
  SectionList,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, fonts, shadow } from "@/src/theme";
import { AppText, Button, TextField } from "@/src/components/ui";
import { api, PriceItem } from "@/src/api";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/components/Toast";

const euro = (n: number) => `${n.toFixed(2)} €`;

export default function Prices() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isMaster } = useAuth();
  const toast = useToast();
  const [prices, setPrices] = useState<PriceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<PriceItem | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [unit, setUnit] = useState("ud");
  const [category, setCategory] = useState("extra");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setPrices(await api.getPrices());
    } catch (e: any) {
      toast.show(e.message || "Error cargando precios", "error");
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

  const openNew = () => {
    setEditing(null);
    setName("");
    setPrice("");
    setUnit("ud");
    setCategory("extra");
    setModalOpen(true);
  };
  const openEdit = (p: PriceItem) => {
    setEditing(p);
    setName(p.name);
    setPrice(String(p.price));
    setUnit(p.unit || "ud");
    setCategory(p.category);
    setModalOpen(true);
  };

  const save = async () => {
    const priceNum = parseFloat(price.replace(",", "."));
    if (!name.trim() || isNaN(priceNum)) {
      toast.show("Introduce nombre y precio válido", "error");
      return;
    }
    setSaving(true);
    try {
      const body = { name: name.trim(), price: priceNum, unit: unit.trim() || "ud", category };
      if (editing) {
        await api.updatePrice(editing.id, body);
        toast.show("Precio actualizado", "success");
      } else {
        await api.createPrice(body);
        toast.show("Precio añadido", "success");
      }
      setModalOpen(false);
      load();
    } catch (e: any) {
      toast.show(e.message || "Error al guardar", "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p: PriceItem) => {
    try {
      await api.deletePrice(p.id);
      setPrices((prev) => prev.filter((x) => x.id !== p.id));
      toast.show("Precio eliminado", "info");
    } catch (e: any) {
      toast.show(e.message || "Error al eliminar", "error");
    }
  };

  const sections = [
    { title: "Revisiones", data: prices.filter((p) => p.category === "revision") },
    { title: "Extras y materiales", data: prices.filter((p) => p.category !== "revision") },
  ].filter((s) => s.data.length > 0);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="prices-back" onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.brandDark} />
        </Pressable>
        <AppText weight="displaySemiBold" size={17} color={colors.onSurface} style={{ flex: 1 }}>
          Base de precios
        </AppText>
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
              <Ionicons name="pricetags-outline" size={40} color={colors.muted} />
              <AppText size={14} color={colors.muted} style={{ marginTop: spacing.sm }}>
                No hay precios. Añade el primero.
              </AppText>
            </View>
          }
          renderSectionHeader={({ section }) => (
            <AppText weight="displaySemiBold" size={14} color={colors.brandDark} style={styles.sectionHead}>
              {section.title}
            </AppText>
          )}
          renderItem={({ item }) => (
            <Pressable testID={`price-row-${item.id}`} style={styles.row} onPress={() => openEdit(item)}>
              <View style={{ flex: 1 }}>
                <AppText weight="medium" size={15} color={colors.onSurface}>
                  {item.name}
                </AppText>
                <AppText size={12} color={colors.muted}>
                  {euro(item.price)} / {item.unit}
                </AppText>
              </View>
              <Pressable testID={`price-delete-${item.id}`} onPress={() => remove(item)} hitSlop={8} style={styles.delBtn}>
                <Ionicons name="trash-outline" size={20} color={colors.danger} />
              </Pressable>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          )}
        />
      )}

      <Pressable
        testID="add-price-fab"
        onPress={openNew}
        style={[styles.fab, { bottom: insets.bottom + spacing.lg }]}
      >
        <Ionicons name="add" size={28} color={colors.white} />
      </Pressable>

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setModalOpen(false)} />
        <KeyboardAwareScrollView
          bottomOffset={20}
          contentContainerStyle={{ flexGrow: 1, justifyContent: "flex-end" }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
            <View style={styles.handle} />
            <AppText weight="displaySemiBold" size={18} color={colors.onSurface} style={{ marginBottom: spacing.lg }}>
              {editing ? "Editar concepto" : "Nuevo concepto"}
            </AppText>
            <TextField label="Nombre" testID="price-name-input" value={name} onChangeText={setName} placeholder="Ej: Filtro P.F" />
            <TextField
              label="Precio (€)"
              testID="price-value-input"
              value={price}
              onChangeText={setPrice}
              placeholder="0.00"
              keyboardType="decimal-pad"
            />
            <TextField label="Unidad" testID="price-unit-input" value={unit} onChangeText={setUnit} placeholder="ud / h" />
            <AppText weight="medium" size={13} color={colors.onSurfaceSecondary} style={{ marginBottom: spacing.sm }}>
              Categoría
            </AppText>
            <View style={styles.catRow}>
              {[
                { k: "revision", l: "Revisión" },
                { k: "extra", l: "Extra / material" },
              ].map((c) => (
                <Pressable
                  key={c.k}
                  testID={`price-cat-${c.k}`}
                  onPress={() => setCategory(c.k)}
                  style={[styles.catOpt, category === c.k && styles.catOptActive]}
                >
                  <AppText
                    weight={category === c.k ? "semibold" : "regular"}
                    size={14}
                    color={category === c.k ? colors.onBrand : colors.onSurfaceSecondary}
                  >
                    {c.l}
                  </AppText>
                </Pressable>
              ))}
            </View>
            <View style={{ height: spacing.lg }} />
            <Button title={editing ? "Guardar cambios" : "Añadir"} testID="price-save-button" onPress={save} loading={saving} />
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
  sectionHead: { marginTop: spacing.lg, marginBottom: spacing.sm },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.md,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    ...shadow.soft,
  },
  delBtn: { padding: 4 },
  empty: { alignItems: "center", marginTop: spacing.xxxl },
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
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(15,36,56,0.4)" },
  sheet: {
    backgroundColor: colors.surfaceCard,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
  },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: spacing.md },
  catRow: { flexDirection: "row", gap: spacing.sm },
  catOpt: {
    flex: 1,
    height: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceInput,
    alignItems: "center",
    justifyContent: "center",
  },
  catOptActive: { backgroundColor: colors.brand, borderColor: colors.brand },
});
