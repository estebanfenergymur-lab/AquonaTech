import React, { useRef } from "react";
import { View, StyleSheet, Pressable } from "react-native";
import SignatureScreen from "react-native-signature-canvas";
import { Ionicons } from "@expo/vector-icons";
import { colors, spacing, radius, fonts } from "@/src/theme";
import { AppText } from "@/src/components/ui";

export default function SignaturePad({
  label,
  value,
  onChange,
  testID,
  onBegin,
  onEnd,
}: {
  label: string;
  value: string | null;
  onChange: (base64: string | null) => void;
  testID?: string;
  onBegin?: () => void;
  onEnd?: () => void;
}) {
  const ref = useRef<any>(null);

  const style = `.m-signature-pad {box-shadow: none; border: none; margin:0;}
    .m-signature-pad--body {border: none;}
    .m-signature-pad--body canvas {width:100% !important; height:100% !important;}
    .m-signature-pad--footer {display: none; margin: 0px;}
    body,html {width: 100%; height: 100%; margin:0; padding:0; overflow:hidden; touch-action:none;}`;

  return (
    <View style={styles.wrap} testID={testID}>
      <View style={styles.header}>
        <AppText weight="semibold" size={14} color={colors.onSurfaceSecondary}>
          {label}
        </AppText>
        <Pressable
          testID={`${testID}-clear`}
          onPress={() => {
            ref.current?.clearSignature();
            onChange(null);
          }}
          style={styles.clearBtn}
        >
          <Ionicons name="refresh" size={15} color={colors.brand} />
          <AppText weight="medium" size={13} color={colors.brand}>
            Borrar
          </AppText>
        </Pressable>
      </View>
      <View style={styles.padBox}>
        <SignatureScreen
          ref={ref}
          onOK={(sig: string) => onChange(sig)}
          onEmpty={() => onChange(null)}
          onBegin={() => onBegin?.()}
          onEnd={() => {
            onEnd?.();
            ref.current?.readSignature();
          }}
          webStyle={style}
          backgroundColor="rgba(255,255,255,1)"
          penColor={colors.brandDark}
          descriptionText=""
          scrollable={false}
          autoClear={false}
        />
        {!value && (
          <View pointerEvents="none" style={styles.placeholder}>
            <Ionicons name="create-outline" size={18} color={colors.muted} />
            <AppText size={13} color={colors.muted}>
              Firme aquí
            </AppText>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.lg },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  clearBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  padBox: {
    height: 170,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    overflow: "hidden",
    backgroundColor: colors.white,
  },
  placeholder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
});
