import React, { useCallback, useState } from "react";
import { View, StyleSheet, Pressable, Modal, ActivityIndicator, FlatList } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, shadow } from "@/src/theme";
import { AppText, Button, TextField } from "@/src/components/ui";
import { api, LoadProduct } from "@/src/api";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/components/Toast";

export default function LoadProducts() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isMaster } = useAuth();
  const toast = useToast();
  const [products, setProducts] = useState<LoadProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<LoadProduct | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setProducts(await api.getLoadProducts());
    } catch (e: any) {
      toast.show(e.message || "Error cargando productos", "error");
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
    setCode("");
    setModalOpen(true);
  };
  const openEdit = (p: LoadProduct) => {
    setEditing(p);
    setName(p.name);
    setCode(p.code);
    setModalOpen(true);
  };

  const save = async () => {
    if (!name.trim() || !code.trim()) {
      toast.show("Introduce nombre y código del producto", "error");
      return;
    }
    setSaving(true);
    try {
      const body = { name: name.trim(), code: code.trim() };
      if (editing) {
        await api.updateLoadProduct(editing.id, body);
        toast.show("Producto actualizado", "success");
      } else {
        await api.createLoadProduct(body);
        toast.show("Producto añadido", "success");
      }
      setModalOpen(false);
      load();
    } catch (e: any) {
      toast.show(e.message || "Error al guardar", "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p: LoadProduct) => {
    try {
      await api.deleteLoadProduct(p.id);
      setProducts((prev) => prev.filter((x) => x.id !== p.id));
      toast.show("Producto eliminado", "info");
    } catch (e: any) {
      toast.show(e.message || "Error al eliminar", "error");
    }
  };

  const q = search.trim().toLowerCase();
  const filtered = q
    ? products.filter((p) => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q))
    : products;

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="load-products-back" onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.brandDark} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText weight="displaySemiBold" size={17} color={colors.onSurface}>
            Productos de carga
          </AppText>
          <AppText size={12} color={colors.muted}>
            {products.length} producto{products.length === 1 ? "" : "s"} en catálogo
          </AppText>
        </View>
      </View>

      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
        <TextField
          testID="load-products-search"
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar por nombre o código"
          autoCapitalize="none"
        />
      </View>

      {loading ? (
        <ActivityIndicator color={colors.brand} style={{ marginTop: spacing.xxl }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: insets.bottom + 100 }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="cube-outline" size={40} color={colors.muted} />
              <AppText size={14} color={colors.muted} style={{ marginTop: spacing.sm, textAlign: "center" }}>
                {q ? "Sin resultados" : "No hay productos. Añade el primero con el botón +."}
              </AppText>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable testID={`load-product-row-${item.id}`} style={styles.row} onPress={() => openEdit(item)}>
              <View style={styles.codeBadge}>
                <AppText weight="semibold" size={12} color={colors.brandDark}>
                  {item.code}
                </AppText>
              </View>
              <AppText weight="medium" size={15} color={colors.onSurface} style={{ flex: 1 }}>
                {item.name}
              </AppText>
              <Pressable testID={`load-product-delete-${item.id}`} onPress={() => remove(item)} hitSlop={8} style={styles.delBtn}>
                <Ionicons name="trash-outline" size={20} color={colors.danger} />
              </Pressable>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Pressable>
          )}
        />
      )}

      <Pressable testID="add-load-product-fab" onPress={openNew} style={[styles.fab, { bottom: insets.bottom + spacing.lg }]}>
        <Ionicons name="add" size={28} color={colors.white} />
      </Pressable>

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setModalOpen(false)} />
        <KeyboardAwareScrollView bottomOffset={20} contentContainerStyle={{ flexGrow: 1, justifyContent: "flex-end" }} keyboardShouldPersistTaps="handled">
          <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
            <View style={styles.handle} />
            <AppText weight="displaySemiBold" size={18} color={colors.onSurface} style={{ marginBottom: spacing.lg }}>
              {editing ? "Editar producto" : "Nuevo producto"}
            </AppText>
            <TextField
              label="Código de producto"
              testID="load-product-code-input"
              value={code}
              onChangeText={setCode}
              placeholder="Ej: FIL-001"
              autoCapitalize="characters"
            />
            <TextField
              label="Nombre"
              testID="load-product-name-input"
              value={name}
              onChangeText={setName}
              placeholder="Ej: Filtro sedimentos 10”"
            />
            <Button title={editing ? "Guardar cambios" : "Añadir"} testID="load-product-save-button" onPress={save} loading={saving} />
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
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    ...shadow.soft,
  },
  codeBadge: {
    backgroundColor: colors.brandSoft,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    minWidth: 64,
    alignItems: "center",
  },
  delBtn: { padding: 4 },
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
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(15,36,56,0.4)" },
  sheet: {
    backgroundColor: colors.surfaceCard,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
  },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: spacing.md },
});
