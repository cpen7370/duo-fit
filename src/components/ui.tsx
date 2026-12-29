import React from 'react';
import {
  ActivityIndicator,
  Appearance,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { addDays, isValidISO, nice, today } from '../lib/dates';

// Colors. Every text color passes WCAG AA (4.5:1) on its background in both
// themes. Use onPrimary for text on a primary filled area.
const LIGHT = {
  dark: false,
  bg: '#F4F2F7',
  card: '#FFFFFF',
  field: '#FFFFFF',
  text: '#17131F',
  sub: '#5F596B',
  line: '#E4E0EA',
  primary: '#6236D3', // purple
  primarySoft: '#EFE9FD',
  onPrimary: '#FFFFFF',
  onPrimarySub: '#E4D9FA',
  hero: '#6236D3', // big purple cards
  onHero: '#FFFFFF',
  onHeroSub: '#E4D9FA',
  accent: '#C8461A', // orange
  accentSoft: '#FDE9E1',
  good: '#13855A',
  goodSoft: '#DFF4EA',
  warn: '#9A6200',
  bad: '#C2303F',
  badSoft: '#FBE3E6',
  partner: '#0B7B95', // teal for partner
  partnerSoft: '#DDF1F6',
};
const DARK: typeof LIGHT = {
  dark: true,
  bg: '#0F0B16',
  card: '#1B1626',
  field: '#241D33',
  text: '#F3F0F8',
  sub: '#A9A2B6',
  line: '#2F2840',
  primary: '#9A7BFF',
  primarySoft: '#2A2140',
  onPrimary: '#120D1A',
  onPrimarySub: '#2B1D52',
  hero: '#3B2A7E',
  onHero: '#FFFFFF',
  onHeroSub: '#D3C7F7',
  accent: '#FF8A5C',
  accentSoft: '#3A2219',
  good: '#4FD1A0',
  goodSoft: '#16302A',
  warn: '#F0B43C',
  bad: '#FF7A86',
  badSoft: '#3A1A20',
  partner: '#3FC1DE',
  partnerSoft: '#132E36',
};
export type ThemeMode = 'system' | 'light' | 'dark';
export const C: typeof LIGHT = { ...(Appearance.getColorScheme() === 'dark' ? DARK : LIGHT) };

/** Switch colors. Screens read C when they render, so remount after this. */
export function applyTheme(mode: ThemeMode) {
  const dark = mode === 'dark' || (mode === 'system' && Appearance.getColorScheme() === 'dark');
  Object.assign(C, dark ? DARK : LIGHT);
  s = makeStyles();
  return dark;
}


export function Screen({
  children,
  onRefresh,
  refreshing = false,
  scroll = true,
  edges = ['top'],
}: {
  children: React.ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  scroll?: boolean;
  edges?: ('top' | 'bottom')[];
}) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={edges}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={s.screen}
            keyboardShouldPersistTaps="handled"
            refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined}
          >
            <View style={s.inner}>{children}</View>
          </ScrollView>
        ) : (
          <View style={[s.screen, s.inner, { flex: 1 }]}>{children}</View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function H1({ children }: { children: React.ReactNode }) {
  return <Text style={s.h1}>{children}</Text>;
}
export function H2({ children, style }: { children: React.ReactNode; style?: object }) {
  return <Text style={[s.h2, style]}>{children}</Text>;
}
export function Sub({ children, style }: { children: React.ReactNode; style?: object }) {
  return <Text style={[s.sub, style]}>{children}</Text>;
}
export function Body({ children, style }: { children: React.ReactNode; style?: object }) {
  return <Text style={[s.body, style]}>{children}</Text>;
}

export function Card({ children, style, tint }: { children: React.ReactNode; style?: ViewStyle; tint?: string }) {
  return <View style={[s.card, tint ? { backgroundColor: tint, borderColor: tint } : null, style]}>{children}</View>;
}

export function Row({ children, style, gap = 8 }: { children: React.ReactNode; style?: ViewStyle; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Button({
  title,
  onPress,
  kind = 'primary',
  disabled,
  loading,
  small,
  style,
}: {
  title: string;
  onPress?: () => void;
  kind?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'partner';
  disabled?: boolean;
  loading?: boolean;
  small?: boolean;
  style?: ViewStyle;
}) {
  const bg = { primary: C.primary, secondary: C.primarySoft, danger: C.badSoft, ghost: 'transparent', partner: C.partner }[kind];
  const fg = { primary: C.onPrimary, secondary: C.primary, danger: C.bad, ghost: C.primary, partner: C.onPrimary }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.btn,
        small && s.btnSmall,
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[s.btnText, small && { fontSize: 14 }, { color: fg }]}>{title}</Text>}
    </Pressable>
  );
}

export function Field({
  label,
  hint,
  style,
  ...props
}: TextInputProps & { label?: string; hint?: string; style?: ViewStyle }) {
  return (
    <View style={[{ marginBottom: 12 }, style]}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput placeholderTextColor="#A59FAF" style={[s.input, props.multiline && { minHeight: 80, textAlignVertical: 'top' }]} {...props} />
      {hint ? <Text style={s.hint}>{hint}</Text> : null}
    </View>
  );
}

/** Numeric field that keeps the raw text so typing "12." works. */
export function NumField({
  label,
  value,
  onChange,
  placeholder,
  style,
  decimal = true,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  style?: ViewStyle;
  decimal?: boolean;
}) {
  return (
    <Field
      label={label}
      value={value}
      onChangeText={(t) => onChange(t.replace(decimal ? /[^0-9.]/g : /[^0-9]/g, ''))}
      keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
      inputMode={decimal ? 'decimal' : 'numeric'}
      placeholder={placeholder}
      style={style}
    />
  );
}

export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const valid = isValidISO(value);
  const [typing, setTyping] = React.useState(!valid);
  const t = today();
  const word = value === t ? 'Today' : value === addDays(t, -1) ? 'Yesterday' : value === addDays(t, 1) ? 'Tomorrow' : '';
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.label}>{label}</Text>
      <Row>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous day" style={s.arrow} onPress={() => valid && onChange(addDays(value, -1))}>
          <Text style={s.arrowText}>{'<'}</Text>
        </Pressable>
        {typing || !valid ? (
          <TextInput
            value={value}
            onChangeText={onChange}
            onBlur={() => isValidISO(value) && setTyping(false)}
            placeholder="YYYY-MM-DD"
            style={[s.input, { flex: 1, minWidth: 0, width: 0, textAlign: 'center' }]}
            autoCapitalize="none"
            autoFocus={typing && valid}
          />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${word || nice(value)}. Tap to type a date`}
            onPress={() => setTyping(true)}
            style={[s.input, { flex: 1, minWidth: 0, width: 0, alignItems: 'center', justifyContent: 'center', paddingVertical: 6 }]}
          >
            <Text style={{ fontSize: 17, fontWeight: '700', color: C.text }}>{word || nice(value)}</Text>
            {word ? <Text style={{ fontSize: 12, color: C.sub }}>{nice(value)}</Text> : null}
          </Pressable>
        )}
        <Pressable accessibilityRole="button" accessibilityLabel="Next day" style={s.arrow} onPress={() => valid && onChange(addDays(value, 1))}>
          <Text style={s.arrowText}>{'>'}</Text>
        </Pressable>
      </Row>
      {!valid ? <Text style={[s.hint, { color: C.bad }]}>Use the format YYYY-MM-DD</Text> : value !== t ? (
        <Pressable onPress={() => onChange(t)} accessibilityRole="button">
          <Text style={[s.hint, { color: C.primary, fontWeight: '600' }]}>Back to today</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Chips<T extends string>({
  options,
  value,
  onChange,
  labels,
  color = C.primary,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  labels?: Partial<Record<T, string>>;
  color?: string;
}) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable
            key={o}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o)}
            style={[s.chip, on && { backgroundColor: color, borderColor: color }]}
          >
            <Text style={[s.chipText, on && { color: C.onPrimary }]}>{labels?.[o] ?? cap(o)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** 0 to 10 scale picker (pain), or 1 to 10 (energy). */
export function Scale({
  label,
  value,
  onChange,
  min = 0,
  max = 10,
  lowText,
  highText,
  danger = true,
}: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  min?: number;
  max?: number;
  lowText?: string;
  highText?: string;
  danger?: boolean;
}) {
  const nums = Array.from({ length: max - min + 1 }, (_, i) => i + min);
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>
        {label}
        {value !== null ? `: ${value}` : ''}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
        {nums.map((n) => {
          const on = value === n;
          const color = danger ? painColor(n) : C.primary;
          return (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityLabel={`${label} ${n}`}
              onPress={() => onChange(on ? null : n)}
              style={[s.scaleBtn, on && { backgroundColor: color, borderColor: color }]}
            >
              <Text style={[s.scaleText, on && { color: C.onPrimary }]}>{n}</Text>
            </Pressable>
          );
        })}
      </View>
      {lowText || highText ? (
        <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
          <Text style={s.hint}>{lowText}</Text>
          <Text style={s.hint}>{highText}</Text>
        </Row>
      ) : null}
    </View>
  );
}

export function painColor(n: number) {
  if (n <= 2) return C.good;
  if (n <= 5) return C.warn;
  return C.bad;
}

export function Bar({ label, value, target, unit = '', color = C.primary }: { label: string; value: number; target?: number | null; unit?: string; color?: string }) {
  const pct = target ? Math.min(value / target, 1) : 0;
  const over = target ? value > target * 1.05 : false;
  return (
    <View style={{ marginBottom: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={s.barLabel}>{label}</Text>
        <Text style={s.barValue}>
          {Math.round(value)}
          {target ? ` of ${target}` : ''} {unit}
        </Text>
      </Row>
      <View style={s.barTrack}>
        <View style={[s.barFill, { width: `${target ? pct * 100 : 0}%`, backgroundColor: over ? C.accent : color }]} />
      </View>
      {target ? (
        <Text style={s.hint}>{value >= target ? (over ? `${Math.round(value - target)} ${unit} over` : 'Target reached') : `${Math.round(target - value)} ${unit} left`}</Text>
      ) : null}
    </View>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <Text style={[s.sub, { textAlign: 'center', paddingVertical: 16 }]}>{children}</Text>;
}

export function ErrorText({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <Text style={{ color: C.bad, marginVertical: 8 }}>{children}</Text>;
}

export function Loading() {
  return (
    <View style={{ padding: 24, alignItems: 'center' }}>
      <ActivityIndicator color={C.primary} />
    </View>
  );
}

export function Pill({ text, color = C.primary, bg = C.primarySoft }: { text: string; color?: string; bg?: string }) {
  return (
    <View style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <Text style={{ color, fontWeight: '600', fontSize: 12 }}>{text}</Text>
    </View>
  );
}

export function ListItem({ title, subtitle, right, onPress, color, noLine }: { title: string; subtitle?: string; right?: React.ReactNode; onPress?: () => void; color?: string; noLine?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [s.item, noLine && { borderBottomWidth: 0, paddingBottom: 4 }, pressed && { opacity: 0.7 }]}>
      {color ? <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: color }} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={s.itemTitle}>{title}</Text>
        {subtitle ? <Text style={s.sub}>{subtitle}</Text> : null}
      </View>
      {right}
      {onPress ? <Text style={{ color: C.sub, fontSize: 18 }}>{'>'}</Text> : null}
    </Pressable>
  );
}

export const cap = (t: string) => (t ? t[0].toUpperCase() + t.slice(1) : t);

function makeStyles() {
  return StyleSheet.create({
  screen: { padding: 16, paddingBottom: 48 },
  inner: { width: '100%', maxWidth: 640, alignSelf: 'center' },
  h1: { fontSize: 28, fontWeight: '800', color: C.text, marginBottom: 4 },
  h2: { fontSize: 18, fontWeight: '700', color: C.text, marginBottom: 8 },
  sub: { fontSize: 14, color: C.sub },
  body: { fontSize: 16, color: C.text, lineHeight: 22 },
  card: { backgroundColor: C.card, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: C.line },
  btn: { borderRadius: 12, paddingVertical: 14, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  btnSmall: { paddingVertical: 8, paddingHorizontal: 12, minHeight: 36, borderRadius: 10 },
  btnText: { fontSize: 16, fontWeight: '700' },
  label: { fontSize: 14, fontWeight: '600', color: C.text, marginBottom: 6 },
  hint: { fontSize: 12, color: C.sub, marginTop: 4 },
  input: { backgroundColor: C.field, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16, color: C.text },
  arrow: { width: 44, height: 48, borderRadius: 12, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 18, fontWeight: '800', color: C.primary },
  chip: { borderWidth: 1, borderColor: C.line, backgroundColor: C.field, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { fontSize: 14, fontWeight: '600', color: C.text },
  scaleBtn: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center' },
  scaleText: { fontWeight: '700', color: C.text },
  barLabel: { fontSize: 14, fontWeight: '600', color: C.text },
  barValue: { fontSize: 14, color: C.sub },
  barTrack: { height: 10, borderRadius: 5, backgroundColor: C.line, marginTop: 6, overflow: 'hidden' },
  barFill: { height: 10, borderRadius: 5 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  itemTitle: { fontSize: 16, fontWeight: '600', color: C.text },
});
}
export let s = makeStyles();
