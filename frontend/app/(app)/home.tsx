import React, { useCallback, useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Animated,
  RefreshControl,
} from "react-native";
import { Image } from "expo-image";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, fonts, shadow } from "@/src/theme";
import { AppText, Card } from "@/src/components/ui";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/components/Toast";
import { api } from "@/src/api";
import { MACHINE_IMAGES } from "@/src/machines";

type TItem = { id: string; name: string; subtitle: string; category: string; image?: string };

const SECTION_META: Record<string, { title: string; icon: string; color: string }> = {
  instalaciones: { title: "Instalaciones", icon: "construct", color: colors.brand },
  revisiones: { title: "Revisiones", icon: "shield-checkmark", color: colors.gold },
  ecofrog: { title: "Revisión Ecofrog", icon: "water", color: colors.brandDark },
};

function CollapsibleSection({
  meta,
  items,
  expanded,
  onToggle,
  onSelect,
}: {
  meta: { title: string; icon: string; color: string };
  items: TItem[];
  expanded: boolean;
  onToggle: () => void;
  onSelect: (id: string) => void;
}) {
  const rotate = React.useRef(new Animated.Value(expanded ? 1 : 0)).current;
  React.useEffect(() => {
    Animated.timing(rotate, {
      toValue: expanded ? 1 : 0,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [expanded, rotate]);
  const spin = rotate.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "90deg"] });

  return (
    <Card style={styles.sectionCard}>
      <Pressable
        testID={`section-toggle-${meta.title.toLowerCase()}`}
        style={styles.sectionHeader}
        onPress={onToggle}
      >
        <View style={[styles.sectionIcon, { backgroundColor: meta.color + "20" }]}>
          <Ionicons name={meta.icon as any} size={20} color={meta.color} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText weight="displaySemiBold" size={17} color={colors.onSurface}>
            {meta.title}
          </AppText>
          <AppText size={12} color={colors.muted}>
            {items.length} plantilla{items.length === 1 ? "" : "s"}
          </AppText>
        </View>
        <Animated.View style={{ transform: [{ rotate: spin }] }}>
          <Ionicons name="chevron-forward" size={22} color={colors.muted} />
        </Animated.View>
      </Pressable>

      {expanded && (
        <View style={styles.itemsWrap}>
          {items.map((it) => (
            <Pressable
              key={it.id}
              testID={`template-card-${it.id}`}
              style={({ pressed }) => [styles.itemCard, pressed && { backgroundColor: colors.brandSoft }]}
              onPress={() => onSelect(it.id)}
            >
              {it.image && MACHINE_IMAGES[it.image] ? (
                <Image source={{ uri: MACHINE_IMAGES[it.image] }} style={styles.itemThumb} contentFit="contain" />
              ) : (
                <View style={styles.itemDot} />
              )}
              <View style={{ flex: 1 }}>
                <AppText weight="semibold" size={15} color={colors.onSurface}>
                  {it.name}
                </AppText>
                {!!it.subtitle && (
                  <AppText size={12} color={colors.muted}>
                    {it.subtitle}
                  </AppText>
                )}
              </View>
              <Ionicons name="document-text-outline" size={20} color={colors.brand} />
            </Pressable>
          ))}
        </View>
      )}
    </Card>
  );
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, isMaster, logout } = useAuth();
  const toast = useToast();
  const [data, setData] = useState<{ instalaciones: TItem[]; revisiones: TItem[]; ecofrog: TItem[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    instalaciones: true,
    revisiones: false,
    ecofrog: false,
  });

  const load = useCallback(async () => {
    try {
      const res = await api.getTemplates();
      setData(res);
    } catch (e: any) {
      toast.show(e.message || "Error cargando plantillas", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Image source={require("../../assets/aquona-logo.png")} style={styles.headerLogo} contentFit="contain" />
        <View style={{ flex: 1 }} />
        <Pressable testID="logout-button" onPress={onLogout} style={styles.iconBtn} hitSlop={8}>
          <Ionicons name="log-out-outline" size={22} color={colors.brandDark} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xxl }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.brand} />}
      >
        <AppText weight="displayBold" size={24} color={colors.onSurface}>
          Hola, {user?.name?.split(" ")[0]}
        </AppText>
        <View style={styles.roleRow}>
          <View style={[styles.roleBadge, { backgroundColor: isMaster ? colors.goldSoft : colors.brandSoft }]}>
            <AppText weight="semibold" size={11} color={isMaster ? colors.warning : colors.brandDark}>
              {isMaster ? "MASTER" : "TÉCNICO"}
            </AppText>
          </View>
        </View>

        <View style={styles.quickRow}>
          <Pressable
            testID="reports-shortcut"
            style={styles.quick}
            onPress={() => router.push("/(app)/reports")}
          >
            <Ionicons name="folder-open-outline" size={22} color={colors.brand} />
            <AppText weight="medium" size={13} color={colors.onSurface}>
              Mis informes
            </AppText>
          </Pressable>
          <Pressable
            testID="intranet-shortcut"
            style={styles.quick}
            onPress={() => router.push("/(app)/intranet")}
          >
            <Ionicons name="globe-outline" size={22} color={colors.brandDark} />
            <AppText weight="medium" size={13} color={colors.onSurface}>
              Intranet
            </AppText>
          </Pressable>
          <Pressable
            testID="help-shortcut"
            style={styles.quick}
            onPress={() => router.push("/(app)/help")}
          >
            <Ionicons name="help-buoy-outline" size={22} color={colors.brand} />
            <AppText weight="medium" size={13} color={colors.onSurface}>
              Ayuda
            </AppText>
          </Pressable>
          <Pressable
            testID="assistant-shortcut"
            style={styles.quick}
            onPress={() => router.push("/(app)/assistant")}
          >
            <Ionicons name="sparkles-outline" size={22} color={colors.gold} />
            <AppText weight="medium" size={13} color={colors.onSurface}>
              Asistente
            </AppText>
          </Pressable>
          <Pressable
            testID="recogida-shortcut"
            style={styles.quick}
            onPress={() => router.push("/(app)/recogida")}
          >
            <Ionicons name="cube-outline" size={22} color={colors.brandDark} />
            <AppText weight="medium" size={13} color={colors.onSurface}>
              Recogida enseres
            </AppText>
          </Pressable>
          {isMaster && (
            <Pressable
              testID="prices-shortcut"
              style={styles.quick}
              onPress={() => router.push("/(app)/prices")}
            >
              <Ionicons name="pricetags-outline" size={22} color={colors.gold} />
              <AppText weight="medium" size={13} color={colors.onSurface}>
                Base de precios
              </AppText>
            </Pressable>
          )}
          {isMaster && (
            <Pressable
              testID="users-shortcut"
              style={styles.quick}
              onPress={() => router.push("/(app)/users")}
            >
              <Ionicons name="people-outline" size={22} color={colors.brandDark} />
              <AppText weight="medium" size={13} color={colors.onSurface}>
                Usuarios
              </AppText>
            </Pressable>
          )}
          {isMaster && (
            <Pressable
              testID="ecofrog-tasks-shortcut"
              style={styles.quick}
              onPress={() => router.push("/(app)/ecofrog-tasks")}
            >
              <Ionicons name="build-outline" size={22} color={colors.gold} />
              <AppText weight="medium" size={13} color={colors.onSurface}>
                Tareas Ecofrog
              </AppText>
            </Pressable>
          )}
        </View>

        {loading ? (
          <ActivityIndicator color={colors.brand} style={{ marginTop: spacing.xxl }} />
        ) : (
          <>
            <CollapsibleSection
              meta={SECTION_META.instalaciones}
              items={data?.instalaciones || []}
              expanded={!!expanded.instalaciones}
              onToggle={() => setExpanded((s) => ({ ...s, instalaciones: !s.instalaciones }))}
              onSelect={(id) => router.push(`/(app)/form/${id}`)}
            />
            <CollapsibleSection
              meta={SECTION_META.revisiones}
              items={data?.revisiones || []}
              expanded={!!expanded.revisiones}
              onToggle={() => setExpanded((s) => ({ ...s, revisiones: !s.revisiones }))}
              onSelect={(id) => router.push(`/(app)/form/${id}`)}
            />
            <CollapsibleSection
              meta={SECTION_META.ecofrog}
              items={data?.ecofrog || []}
              expanded={!!expanded.ecofrog}
              onToggle={() => setExpanded((s) => ({ ...s, ecofrog: !s.ecofrog }))}
              onSelect={(id) => router.push(`/(app)/form/${id}`)}
            />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    backgroundColor: colors.surfaceCard,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLogo: { width: 96, height: 40 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceTertiary,
  },
  roleRow: { flexDirection: "row", marginTop: spacing.sm, marginBottom: spacing.lg },
  roleBadge: { paddingHorizontal: spacing.md, paddingVertical: 4, borderRadius: radius.pill },
  quickRow: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.xl, flexWrap: "wrap" },
  quick: {
    flex: 1,
    minWidth: 100,
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: "center",
    gap: spacing.xs,
    ...shadow.soft,
  },
  sectionCard: { padding: 0, marginBottom: spacing.lg, overflow: "hidden" },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg },
  sectionIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  itemsWrap: { paddingHorizontal: spacing.md, paddingBottom: spacing.md, gap: spacing.sm },
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surfaceTertiary,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  itemDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.gold },
  itemThumb: { width: 44, height: 44, borderRadius: radius.sm, backgroundColor: colors.white },
});
