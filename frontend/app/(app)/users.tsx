import React, { useCallback, useState } from "react";
import { View, StyleSheet, Pressable, Modal, ActivityIndicator, FlatList } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, fonts, shadow } from "@/src/theme";
import { AppText, Button, TextField } from "@/src/components/ui";
import { api } from "@/src/api";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/components/Toast";

export default function Users() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isMaster } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("TECNICO");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.getUsers();
      setUsers(res);
    } catch (e: any) {
      toast.show(e.message || "Error cargando usuarios", "error");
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

  const save = async () => {
    if (!name.trim() || !email.trim() || password.length < 4) {
      toast.show("Completa nombre, email y contraseña (mín. 4)", "error");
      return;
    }
    setSaving(true);
    try {
      await api.register({ name: name.trim(), email: email.trim(), password, role });
      toast.show("Usuario creado", "success");
      setModalOpen(false);
      setName("");
      setEmail("");
      setPassword("");
      setRole("TECNICO");
      load();
    } catch (e: any) {
      toast.show(e.message || "Error al crear usuario", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="users-back" onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.brandDark} />
        </Pressable>
        <AppText weight="displaySemiBold" size={17} color={colors.onSurface} style={{ flex: 1 }}>
          Usuarios
        </AppText>
      </View>

      {loading ? (
        <ActivityIndicator color={colors.brand} style={{ marginTop: spacing.xxl }} />
      ) : (
        <FlatList
          data={users}
          keyExtractor={(u) => u.id}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + 100 }}
          renderItem={({ item }) => (
            <View style={styles.row} testID={`user-row-${item.id}`}>
              <View style={[styles.avatar, { backgroundColor: item.role === "MASTER" ? colors.goldSoft : colors.brandSoft }]}>
                <Ionicons name="person" size={18} color={item.role === "MASTER" ? colors.warning : colors.brandDark} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText weight="medium" size={15} color={colors.onSurface}>
                  {item.name}
                </AppText>
                <AppText size={12} color={colors.muted}>
                  {item.email}
                </AppText>
              </View>
              <View style={[styles.tag, { backgroundColor: item.role === "MASTER" ? colors.goldSoft : colors.brandSoft }]}>
                <AppText size={10} weight="semibold" color={item.role === "MASTER" ? colors.warning : colors.brandDark}>
                  {item.role}
                </AppText>
              </View>
            </View>
          )}
        />
      )}

      <Pressable testID="add-user-fab" onPress={() => setModalOpen(true)} style={[styles.fab, { bottom: insets.bottom + spacing.lg }]}>
        <Ionicons name="person-add" size={24} color={colors.white} />
      </Pressable>

      <Modal visible={modalOpen} transparent animationType="slide" onRequestClose={() => setModalOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setModalOpen(false)} />
        <KeyboardAwareScrollView bottomOffset={20} contentContainerStyle={{ flexGrow: 1, justifyContent: "flex-end" }} keyboardShouldPersistTaps="handled">
          <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
            <View style={styles.handle} />
            <AppText weight="displaySemiBold" size={18} color={colors.onSurface} style={{ marginBottom: spacing.lg }}>
              Nuevo usuario
            </AppText>
            <TextField label="Nombre" testID="user-name-input" value={name} onChangeText={setName} placeholder="Nombre y apellidos" />
            <TextField label="Email" testID="user-email-input" value={email} onChangeText={setEmail} placeholder="correo@aquona.com" autoCapitalize="none" keyboardType="email-address" />
            <TextField label="Contraseña" testID="user-password-input" value={password} onChangeText={setPassword} placeholder="••••••" secureTextEntry />
            <AppText weight="medium" size={13} color={colors.onSurfaceSecondary} style={{ marginBottom: spacing.sm }}>
              Rol
            </AppText>
            <View style={styles.catRow}>
              {[
                { k: "TECNICO", l: "Técnico" },
                { k: "MASTER", l: "Master" },
              ].map((c) => (
                <Pressable key={c.k} testID={`user-role-${c.k}`} onPress={() => setRole(c.k)} style={[styles.catOpt, role === c.k && styles.catOptActive]}>
                  <AppText weight={role === c.k ? "semibold" : "regular"} size={14} color={role === c.k ? colors.onBrand : colors.onSurfaceSecondary}>
                    {c.l}
                  </AppText>
                </Pressable>
              ))}
            </View>
            <View style={{ height: spacing.lg }} />
            <Button title="Crear usuario" testID="user-save-button" onPress={save} loading={saving} />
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
    padding: spacing.lg,
    marginBottom: spacing.sm,
    ...shadow.soft,
  },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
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
  sheet: { backgroundColor: colors.surfaceCard, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: spacing.lg },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: spacing.md },
  catRow: { flexDirection: "row", gap: spacing.sm },
  catOpt: { flex: 1, height: 46, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceInput, alignItems: "center", justifyContent: "center" },
  catOptActive: { backgroundColor: colors.brand, borderColor: colors.brand },
});
