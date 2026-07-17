import React, { useCallback, useRef, useState } from "react";
import { View, StyleSheet, Pressable, ScrollView, ActivityIndicator } from "react-native";
import { KeyboardAwareScrollView, KeyboardStickyView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, shadow } from "@/src/theme";
import { AppText, TextField } from "@/src/components/ui";
import { api } from "@/src/api";
import { useToast } from "@/src/components/Toast";

type Msg = { role: string; content: string };
const SESSION = "assistant";

const SUGGESTIONS = [
  "¿Cómo cambio la membrana de una ósmosis?",
  "Pasos para revisar un ORION 2.0",
  "El agua sale con mal sabor, ¿qué reviso?",
];

export default function Assistant() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const scrollRef = useRef<ScrollView>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      setMessages(await api.aiChatHistory(SESSION));
    } catch {}
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const send = async (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || sending) return;
    setInput("");
    setMessages((m) => [...m, { role: "user", content: msg }]);
    setSending(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    try {
      const res = await api.aiChat(SESSION, msg);
      setMessages((m) => [...m, { role: "assistant", content: res.reply }]);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    } catch (e: any) {
      toast.show(e.message || "Error de IA", "error");
      setMessages((m) => [...m, { role: "assistant", content: "Lo siento, ha ocurrido un error. Inténtalo de nuevo." }]);
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="assistant-back" onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.brandDark} />
        </Pressable>
        <View style={[styles.aiIcon]}>
          <Ionicons name="sparkles" size={18} color={colors.white} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText weight="displaySemiBold" size={16} color={colors.onSurface}>Asistente técnico</AppText>
          <AppText size={11} color={colors.muted}>IA · gpt-4o</AppText>
        </View>
      </View>

      <KeyboardAwareScrollView
        ref={scrollRef as any}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}
        bottomOffset={80}
        keyboardShouldPersistTaps="handled"
      >
        {messages.length === 0 && (
          <View style={styles.welcome}>
            <View style={styles.bigIcon}><Ionicons name="sparkles" size={30} color={colors.brand} /></View>
            <AppText weight="displaySemiBold" size={17} color={colors.onSurface} style={{ marginTop: spacing.md, textAlign: "center" }}>
              ¿En qué te ayudo?
            </AppText>
            <AppText size={13} color={colors.muted} style={{ textAlign: "center", marginTop: 4 }}>
              Pregúntame sobre equipos, instalaciones o revisiones.
            </AppText>
            <View style={{ marginTop: spacing.lg, gap: spacing.sm, width: "100%" }}>
              {SUGGESTIONS.map((s, i) => (
                <Pressable key={i} testID={`suggestion-${i}`} style={styles.suggestion} onPress={() => send(s)}>
                  <Ionicons name="chatbubble-ellipses-outline" size={16} color={colors.brand} />
                  <AppText size={13} color={colors.onSurface} style={{ flex: 1 }}>{s}</AppText>
                </Pressable>
              ))}
            </View>
          </View>
        )}
        {messages.map((m, i) => (
          <View key={i} style={[styles.bubble, m.role === "user" ? styles.userBubble : styles.aiBubble]}>
            <AppText size={14} color={m.role === "user" ? colors.white : colors.onSurface}>{m.content}</AppText>
          </View>
        ))}
        {sending && (
          <View style={[styles.bubble, styles.aiBubble, { flexDirection: "row", gap: spacing.sm }]}>
            <ActivityIndicator size="small" color={colors.brand} />
            <AppText size={14} color={colors.muted}>Escribiendo…</AppText>
          </View>
        )}
      </KeyboardAwareScrollView>

      <KeyboardStickyView offset={{ closed: 0, opened: 0 }}>
        <View style={[styles.inputBar, { paddingBottom: insets.bottom + spacing.sm }]}>
          <TextField
            testID="assistant-input"
            value={input}
            onChangeText={setInput}
            placeholder="Escribe tu pregunta…"
            style={{ flex: 1, marginBottom: 0 }}
            onSubmitEditing={() => send()}
            returnKeyType="send"
          />
          <Pressable testID="assistant-send" onPress={() => send()} disabled={sending} style={[styles.sendBtn, sending && { opacity: 0.5 }]}>
            <Ionicons name="arrow-up" size={22} color={colors.white} />
          </Pressable>
        </View>
      </KeyboardStickyView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.sm, backgroundColor: colors.surfaceCard, borderBottomWidth: 1, borderBottomColor: colors.border },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  aiIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  welcome: { alignItems: "center", marginTop: spacing.xxl, paddingHorizontal: spacing.md },
  bigIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.brandSoft, alignItems: "center", justifyContent: "center" },
  suggestion: { flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.surfaceCard, borderRadius: radius.md, padding: spacing.md, ...shadow.soft },
  bubble: { maxWidth: "88%", borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.sm },
  userBubble: { alignSelf: "flex-end", backgroundColor: colors.brand, borderBottomRightRadius: 4 },
  aiBubble: { alignSelf: "flex-start", backgroundColor: colors.surfaceCard, borderBottomLeftRadius: 4, ...shadow.soft },
  inputBar: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, backgroundColor: colors.surfaceCard, borderTopWidth: 1, borderTopColor: colors.border },
  sendBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
});
