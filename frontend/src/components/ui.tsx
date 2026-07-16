import React from "react";
import {
  Text,
  TextInput,
  Pressable,
  View,
  StyleSheet,
  ActivityIndicator,
  TextInputProps,
  ViewStyle,
} from "react-native";
import { colors, spacing, radius, fonts, shadow } from "@/src/theme";

export function AppText({
  children,
  style,
  weight = "regular",
  size = 14,
  color = colors.onSurface,
  numberOfLines,
}: {
  children: React.ReactNode;
  style?: any;
  weight?: keyof typeof fonts;
  size?: number;
  color?: string;
  numberOfLines?: number;
}) {
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[{ fontFamily: fonts[weight], fontSize: size, color }, style]}
    >
      {children}
    </Text>
  );
}

export function Button({
  title,
  onPress,
  variant = "primary",
  loading,
  disabled,
  testID,
  icon,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger" | "gold";
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
  icon?: React.ReactNode;
  style?: ViewStyle;
}) {
  const isDisabled = disabled || loading;
  const bg =
    variant === "primary"
      ? colors.brand
      : variant === "gold"
      ? colors.gold
      : variant === "danger"
      ? colors.danger
      : variant === "secondary"
      ? colors.brandSoft
      : "transparent";
  const fg =
    variant === "secondary" ? colors.brandDark : variant === "ghost" ? colors.brand : colors.white;
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: isDisabled ? 0.6 : pressed ? 0.9 : 1 },
        variant === "ghost" && { borderWidth: 0 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.buttonRow}>
          {icon}
          <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function TextField({
  label,
  hint,
  style,
  ...props
}: TextInputProps & { label?: string; hint?: string }) {
  return (
    <View style={styles.fieldWrap}>
      {label ? (
        <AppText weight="medium" size={13} color={colors.onSurfaceSecondary} style={styles.fieldLabel}>
          {label}
        </AppText>
      ) : null}
      <TextInput
        placeholderTextColor={colors.muted}
        style={[styles.input, style]}
        {...props}
      />
      {hint ? (
        <AppText size={11} color={colors.muted} style={{ marginTop: 4 }}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  buttonRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  buttonText: { fontFamily: fonts.displaySemiBold, fontSize: 16 },
  fieldWrap: { marginBottom: spacing.lg },
  fieldLabel: { marginBottom: spacing.xs },
  input: {
    backgroundColor: colors.surfaceInput,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 50,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.onSurface,
  },
  card: {
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...shadow.card,
  },
});
