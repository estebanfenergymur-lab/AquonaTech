import React, { useEffect, useState } from "react";
import { View, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import {
  KeyboardAwareScrollView,
  KeyboardStickyView,
} from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { colors, spacing, radius, fonts, shadow } from "@/src/theme";
import { AppText, Button, TextField } from "@/src/components/ui";
import { api, Template, TemplateField } from "@/src/api";
import { MACHINE_IMAGES } from "@/src/machines";
import { MODEL_IMAGES, FAMILY_IMAGE_OVERRIDES } from "@/src/machineModels";
import { useDraft } from "@/src/context/DraftContext";
import { useToast } from "@/src/components/Toast";
import ClientSearchModal, { Client } from "@/src/components/ClientSearchModal";
import PhotoPicker from "@/src/components/PhotoPicker";

function keyboardType(f: TemplateField): any {
  if (f.keyboard === "phone") return "phone-pad";
  if (f.keyboard === "numeric") return "number-pad";
  if (f.keyboard === "decimal") return "decimal-pad";
  return "default";
}

function Field({
  field,
  value,
  onChange,
  onGenerate,
  generating,
  photoUri,
  onPhotoChange,
}: {
  field: TemplateField;
  value: any;
  onChange: (v: any) => void;
  onGenerate?: (field: TemplateField) => void;
  generating?: boolean;
  photoUri?: string;
  onPhotoChange?: (uri: string | null) => void;
}) {
  if (field.type === "checklist") {
    return (
      <View style={styles.checklistRow}>
        <AppText weight="medium" size={14} color={colors.onSurface} style={styles.checklistLabel}>
          {field.label}
        </AppText>
        <View style={styles.optRow}>
          {(field.options || []).map((opt) => {
            const active = value === opt;
            return (
              <Pressable
                key={opt}
                testID={`opt-${field.key}-${opt}`}
                onPress={() => onChange(active ? null : opt)}
                style={[styles.opt, active && styles.optActive]}
              >
                <AppText
                  weight={active ? "semibold" : "regular"}
                  size={12}
                  color={active ? colors.onBrand : colors.onSurfaceSecondary}
                >
                  {opt}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  if (field.type === "checkbox") {
    const on = !!value;
    return (
      <Pressable
        testID={`check-${field.key}`}
        style={styles.checkboxRow}
        onPress={() => onChange(!on)}
      >
        <View style={[styles.checkbox, on && styles.checkboxOn]}>
          {on && <Ionicons name="checkmark" size={16} color={colors.white} />}
        </View>
        <AppText size={14} color={colors.onSurface} style={{ flex: 1 }}>
          {field.label}
        </AppText>
      </Pressable>
    );
  }

  if (field.type === "gasnogas") {
    return (
      <View style={styles.checklistRow}>
        <AppText weight="medium" size={14} color={colors.onSurface} style={styles.checklistLabel}>
          {field.label}
        </AppText>
        <View style={styles.optRow}>
          {["Con gas", "Sin gas"].map((opt) => {
            const active = value === opt;
            return (
              <Pressable
                key={opt}
                testID={`opt-${field.key}-${opt}`}
                onPress={() => onChange(active ? null : opt)}
                style={[styles.opt, active && styles.optActive]}
              >
                <AppText
                  weight={active ? "semibold" : "regular"}
                  size={13}
                  color={active ? colors.onBrand : colors.onSurfaceSecondary}
                >
                  {opt}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  if (field.type === "textarea") {
    return (
      <View style={{ marginBottom: spacing.lg }}>
        <View style={styles.textareaHead}>
          <AppText weight="medium" size={13} color={colors.onSurfaceSecondary}>
            {field.label}
          </AppText>
          {onGenerate ? (
            <Pressable
              testID={`ai-generate-${field.key}`}
              onPress={() => onGenerate(field)}
              disabled={generating}
              style={styles.aiBtn}
              hitSlop={6}
            >
              {generating ? (
                <ActivityIndicator size="small" color={colors.brand} />
              ) : (
                <Ionicons name="sparkles" size={14} color={colors.brand} />
              )}
              <AppText weight="semibold" size={12} color={colors.brand}>
                Generar con IA
              </AppText>
            </Pressable>
          ) : null}
        </View>
        <TextField
          hint={field.hint}
          value={value ?? ""}
          onChangeText={onChange}
          multiline
          numberOfLines={4}
          style={{ minHeight: 96, paddingTop: spacing.md, textAlignVertical: "top", marginBottom: 0 }}
        />
      </View>
    );
  }

  return (
    <View style={{ marginBottom: field.photo ? spacing.sm : 0 }}>
      <TextField
        label={field.required ? `${field.label} *` : field.label}
        hint={field.hint}
        value={value ?? ""}
        onChangeText={onChange}
        multiline={false}
        keyboardType={keyboardType(field)}
        placeholder={field.type === "date" ? "dd/mm/aaaa" : undefined}
        style={field.photo ? { marginBottom: spacing.sm } : undefined}
      />
      {field.photo ? (
        <PhotoPicker
          label="Foto de la etiqueta"
          hint="Fotografía la etiqueta del nº de serie"
          photos={photoUri ? [photoUri] : []}
          onChange={(arr) => onPhotoChange?.(arr[0] || null)}
          single
          testID={`photo-${field.key}`}
        />
      ) : null}
    </View>
  );
}

export default function FormScreen() {
  const { templateId } = useLocalSearchParams<{ templateId: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();
  const { startDraft, setValues } = useDraft();
  const [template, setTemplate] = useState<Template | null>(null);
  const [values, setLocal] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [clientModal, setClientModal] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const t = await api.getTemplate(String(templateId));
        setTemplate(t);
        startDraft(t);
        const today = new Date().toLocaleDateString("es-ES");
        setLocal({ fecha: today });
      } catch (e: any) {
        toast.show(e.message || "Error cargando plantilla", "error");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateId]);

  const setVal = (k: string, v: any) => setLocal((prev) => ({ ...prev, [k]: v }));
  const [genKey, setGenKey] = useState<string | null>(null);

  const onGenerate = async (field: TemplateField) => {
    if (!template) return;
    setGenKey(field.key);
    try {
      const res = await api.aiGenerateText({
        kind: field.label,
        template_name: template.name,
        category: template.category,
        values,
        line_items: [],
      });
      setVal(field.key, res.text);
      toast.show("Texto generado con IA", "success");
    } catch (e: any) {
      toast.show(e.message || "Error al generar", "error");
    } finally {
      setGenKey(null);
    }
  };

  const onSelectClient = (c: Client) => {
    setLocal((prev) => ({
      ...prev,
      razon_social: `${c.nombre} ${c.apellido}`.trim(),
      direccion: c.direccion || prev.direccion,
      poblacion: c.poblacion || prev.poblacion,
      tel_movil: c.telefono || prev.tel_movil,
      n_contrato: c.n_contrato || prev.n_contrato,
      n_cliente: c.n_cliente || prev.n_cliente,
      tipo_pago: c.tipo,
    }));
    setClientModal(false);
    toast.show(`Cliente cargado: ${c.nombre} ${c.apellido}`, "success");
  };

  const onContinue = () => {
    if (!template) return;
    const missing: string[] = [];
    for (const sec of template.sections) {
      for (const f of sec.fields) {
        if (f.required) {
          const v = values[f.key];
          if (v === undefined || v === null || String(v).trim() === "") {
            missing.push(f.label);
          }
        }
      }
    }
    if (missing.length > 0) {
      toast.show(
        `Faltan campos obligatorios: ${missing.join(", ")}`,
        "error",
      );
      return;
    }
    setValues(values);
    router.push("/(app)/summary");
  };

  if (loading || !template) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.brand} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable testID="form-back" onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.brandDark} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <AppText weight="displaySemiBold" size={17} color={colors.onSurface} numberOfLines={1}>
            {template.name}
          </AppText>
          <AppText size={12} color={colors.muted} numberOfLines={1}>
            {template.subtitle}
          </AppText>
        </View>
      </View>

      <KeyboardAwareScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}
        bottomOffset={90}
        keyboardShouldPersistTaps="handled"
      >
        {(() => {
          const modelImg = values.modelo ? MODEL_IMAGES[values.modelo] : undefined;
          const machineImg = modelImg || (template.image ? (FAMILY_IMAGE_OVERRIDES[template.image] || MACHINE_IMAGES[template.image]) : undefined);
          return machineImg ? (
            <View style={styles.machineCard} testID="machine-image">
              <Image
                source={{ uri: machineImg }}
                style={styles.machineImg}
                contentFit="contain"
              />
              <View style={styles.machineCaption}>
                <AppText weight="displaySemiBold" size={15} color={colors.onSurface}>
                  {template.name}{values.modelo ? ` · ${values.modelo}` : ""}
                </AppText>
                <AppText size={12} color={colors.muted}>
                  {template.subtitle}
                </AppText>
              </View>
            </View>
          ) : null;
        })()}

        <Pressable testID="search-client-button" style={styles.clientBtn} onPress={() => setClientModal(true)}>
          <Ionicons name="search" size={18} color={colors.brand} />
          <View style={{ flex: 1 }}>
            <AppText weight="semibold" size={14} color={colors.brandDark}>
              Buscar cliente
            </AppText>
            <AppText size={11} color={colors.muted}>
              Autocompletar desde la base de datos
            </AppText>
          </View>
          {values.tipo_pago ? (
            <View style={[styles.tipoChip, { backgroundColor: values.tipo_pago === "financiado" ? colors.goldSoft : colors.brandSoft }]}>
              <AppText size={10} weight="semibold" color={values.tipo_pago === "financiado" ? colors.warning : colors.brandDark}>
                {values.tipo_pago === "financiado" ? "FINANCIADO" : "CONTADO"}
              </AppText>
            </View>
          ) : (
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          )}
        </Pressable>

        {template.sections.map((sec, i) => (
          <View key={i} style={styles.section}>
            <View style={styles.sectionTitleWrap}>
              <View style={styles.sectionBar} />
              <AppText weight="displaySemiBold" size={15} color={colors.brandDark}>
                {sec.title}
              </AppText>
            </View>
            <View style={styles.sectionBody}>
              {sec.fields.map((f) => (
                <Field
                  key={f.key}
                  field={f}
                  value={values[f.key]}
                  onChange={(v) => setVal(f.key, v)}
                  onGenerate={f.type === "textarea" ? onGenerate : undefined}
                  generating={genKey === f.key}
                  photoUri={values[`${f.key}__foto`]}
                  onPhotoChange={(uri) => setVal(`${f.key}__foto`, uri)}
                />
              ))}
            </View>
          </View>
        ))}
      </KeyboardAwareScrollView>

      <KeyboardStickyView offset={{ closed: 0, opened: 0 }}>
        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
          <Button
            title="Continuar a resumen"
            testID="form-continue-button"
            onPress={onContinue}
            icon={<Ionicons name="arrow-forward" size={18} color={colors.white} />}
          />
        </View>
      </KeyboardStickyView>
      <ClientSearchModal visible={clientModal} onClose={() => setClientModal(false)} onSelect={onSelectClient} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface },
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
  machineCard: {
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    alignItems: "center",
    ...shadow.soft,
  },
  machineImg: { width: "100%", height: 160, backgroundColor: colors.surfaceTertiary, borderRadius: radius.md },
  machineCaption: { alignItems: "center", marginTop: spacing.sm },
  clientBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.brandSoft,
    padding: spacing.md,
    marginBottom: spacing.lg,
    ...shadow.soft,
  },
  tipoChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
  section: { marginBottom: spacing.xl },
  sectionTitleWrap: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.md },
  sectionBar: { width: 4, height: 18, borderRadius: 2, backgroundColor: colors.gold },
  sectionBody: {
    backgroundColor: colors.surfaceCard,
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...shadow.soft,
  },
  checklistRow: { marginBottom: spacing.lg },
  textareaHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.xs },
  aiBtn: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: colors.brandSoft, paddingHorizontal: spacing.sm, paddingVertical: 5, borderRadius: radius.pill },
  checklistLabel: { marginBottom: spacing.sm },
  optRow: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  opt: {
    paddingHorizontal: spacing.md,
    height: 40,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceInput,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 72,
  },
  optActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.xs,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  checkboxOn: { backgroundColor: colors.brand, borderColor: colors.brand },
  footer: {
    backgroundColor: colors.surfaceCard,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
