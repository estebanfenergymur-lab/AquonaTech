import React, { useRef, useState } from "react";
import { View, StyleSheet, Pressable, ActivityIndicator, Platform, Linking } from "react-native";
import { WebView } from "react-native-webview";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius } from "@/src/theme";
import { AppText, Button } from "@/src/components/ui";

const INTRANET_URL = process.env.EXPO_PUBLIC_INTRANET_URL || "https://siglhogar.net/intranet.php";

export default function Intranet() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const webRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="intranet-back" onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.brandDark} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText weight="displaySemiBold" size={16} color={colors.onSurface}>
            Intranet Siglhogar
          </AppText>
          <AppText size={11} color={colors.muted}>
            Gestión de documentación
          </AppText>
        </View>
        <Pressable testID="intranet-reload" onPress={() => webRef.current?.reload()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="refresh" size={20} color={colors.brandDark} />
        </Pressable>
      </View>

      {Platform.OS === "web" ? (
        <View style={styles.webFallback}>
          <Ionicons name="open-outline" size={40} color={colors.brand} />
          <AppText size={14} color={colors.onSurfaceSecondary} style={{ textAlign: "center", marginVertical: spacing.md }}>
            Abre la intranet en el navegador para iniciar sesión y subir el parte.
          </AppText>
          <Button title="Abrir intranet" testID="intranet-open-web" onPress={() => Linking.openURL(INTRANET_URL)} />
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <WebView
            ref={webRef}
            source={{ uri: INTRANET_URL }}
            onLoadStart={() => setLoading(true)}
            onLoadEnd={() => setLoading(false)}
            startInLoadingState
            style={{ flex: 1 }}
          />
          {loading && (
            <View style={styles.loader} pointerEvents="none">
              <ActivityIndicator size="large" color={colors.brand} />
            </View>
          )}
        </View>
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
  loader: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface },
  webFallback: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl },
});
