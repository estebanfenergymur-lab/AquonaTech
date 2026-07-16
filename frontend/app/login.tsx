import React, { useState } from "react";
import { View, StyleSheet, ImageBackground, Pressable } from "react-native";
import { Image } from "expo-image";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, fonts, shadow } from "@/src/theme";
import { AppText, Button, TextField, Card } from "@/src/components/ui";
import { useAuth } from "@/src/context/AuthContext";
import { useToast } from "@/src/components/Toast";

export default function Login() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { login } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!email.trim() || !password) {
      toast.show("Introduce email y contraseña", "error");
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace("/(app)/home");
    } catch (e: any) {
      toast.show(e.message || "No se pudo iniciar sesión", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground
      source={require("../assets/aquona-bg.png")}
      style={styles.bg}
      resizeMode="cover"
    >
      <View style={styles.overlay} />
      <KeyboardAwareScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.xl },
        ]}
        bottomOffset={20}
      >
        <View style={styles.logoWrap}>
          <Image
            source={require("../assets/aquona-logo.png")}
            style={styles.logo}
            contentFit="contain"
          />
          <AppText weight="displayBold" size={18} color={colors.brandDark} style={{ marginTop: spacing.md }}>
            Servicio Técnico
          </AppText>
          <AppText size={13} color={colors.onSurfaceSecondary}>
            Instalaciones y revisiones
          </AppText>
        </View>

        <Card style={styles.card}>
          <AppText weight="displaySemiBold" size={20} color={colors.onSurface} style={{ marginBottom: spacing.lg }}>
            Iniciar sesión
          </AppText>
          <TextField
            label="Email"
            testID="login-email-input"
            value={email}
            onChangeText={setEmail}
            placeholder="tucorreo@aquona.com"
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
          <View>
            <TextField
              label="Contraseña"
              testID="login-password-input"
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              secureTextEntry={!showPass}
            />
            <Pressable
              testID="toggle-password-visibility"
              onPress={() => setShowPass((s) => !s)}
              style={styles.eye}
              hitSlop={10}
            >
              <Ionicons name={showPass ? "eye-off" : "eye"} size={20} color={colors.muted} />
            </Pressable>
          </View>
          <Button title="Entrar" onPress={onSubmit} loading={loading} testID="login-submit-button" />
        </Card>

        <View style={styles.gold} />
        <AppText size={11} color={colors.onSurfaceSecondary} style={styles.footer}>
          AQUONA · Grupo Siglhogar
        </AppText>
      </KeyboardAwareScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: colors.surface },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(232,241,248,0.55)" },
  scroll: { flexGrow: 1, justifyContent: "center", paddingHorizontal: spacing.xl },
  logoWrap: { alignItems: "center", marginBottom: spacing.xl },
  logo: { width: 130, height: 90 },
  card: { padding: spacing.xl, ...shadow.card },
  eye: { position: "absolute", right: spacing.md, top: 36 },
  gold: {
    alignSelf: "center",
    width: 48,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.gold,
    marginTop: spacing.xl,
  },
  footer: { textAlign: "center", marginTop: spacing.md },
});
