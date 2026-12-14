import { useT } from "@/lib/translate";
import { CURRENCIES, type Currency } from "@getfoss/shared/sponsor";
import { colors, radius } from "@getfoss/shared/theme";
import { useState } from "react";
import { StyleSheet, TextInput, TurboModuleRegistry, View } from "react-native";
import { FilterBar } from "@/components/FilterBar";
import { Control, Row, Section } from "@/components/Section";
import { API_URL, post } from "@/lib/api";
import { openLink } from "@/lib/links";
import { useTheme } from "@/lib/theme";

const COFFEE = "https://buymeacoffee.com/getfoss";
const CURRENCY_OPTIONS = (Object.keys(CURRENCIES) as Currency[]).map((id) => ({ value: id, label: `${CURRENCIES[id].symbol} ${id}` }));
const PINK = colors.light.pink;

type Order = { ok: true; keyId: string; orderId: string; amount: number; currency: string } | { ok: false; error: string };

/** India pays in rupees; anywhere else starts in dollars. */
const homeCurrency = (): Currency => (/^Asia\/(Kolkata|Calcutta)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone) ? "INR" : "USD");

/** Sponsoring through Razorpay's native checkout, or on Buy Me a Coffee. */
export function SponsorSection() {
  const t = useT();
  const { c } = useTheme();
  const [currency, setCurrency] = useState<Currency>(homeCurrency);
  const [amount, setAmount] = useState(() => String(CURRENCIES[currency].presets[1]));
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const info = CURRENCIES[currency];

  const pick = (next: Currency) => {
    setCurrency(next);
    setAmount(String(CURRENCIES[next].presets[1]));
    setStatus("");
  };

  const pay = async () => {
    if (busy) return;
    // the SDK is native code, so Expo Go and older builds don't have it: use the website there
    if (!TurboModuleRegistry.get("RNRazorpayCheckout")) return openLink(`${API_URL}/sponsor`);
    setBusy(true);
    setStatus("Opening…");
    let paymentId = "";
    try {
      const order = await post<Order>("/api/sponsor/order", { amount: Number(amount), currency, name, message });
      if (!order.ok) return setStatus(order.error);
      // loaded here, not at the top: importing it without the native module crashes on iOS
      const RazorpayCheckout = (await import("react-native-razorpay")).default;
      const paid = await RazorpayCheckout.open({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency as Currency,
        name: "GetFoss",
        description: "Sponsorship",
        image: `${API_URL}/logo.png`,
        notes: { purpose: "GetFoss sponsorship" },
        prefill: { name },
        theme: { color: colors.light.accent },
      });
      paymentId = paid.razorpay_payment_id;
      const check = await post<{ ok: boolean }>("/api/sponsor/verify", paid);
      setStatus(check.ok ? "Thank you for sponsoring!" : `Not confirmed. Contact us with ${paymentId}`);
    } catch {
      // closing the payment screen lands here too
      setStatus(paymentId ? `Not confirmed. Contact us with ${paymentId}` : "Payment not completed");
    } finally {
      setBusy(false);
    }
  };

  const field = [styles.field, { backgroundColor: c.surface2, color: c.text }];

  return (
    <Section title="Sponsor GetFoss" note="Sponsorships pay only for the server and web hosting of getfoss.space. Payments are handled by Razorpay or Buy Me a Coffee.">
      <Control label="Currency" icon={{ ios: "banknote", android: "payments", color: PINK }}>
        <FilterBar options={CURRENCY_OPTIONS} value={currency} onChange={pick} />
      </Control>
      <Control label="Amount" icon={{ ios: "number", android: "tag", color: PINK }}>
        <FilterBar options={info.presets.map((v) => ({ value: String(v), label: `${info.symbol}${v}` }))} value={amount} onChange={setAmount} />
        <View style={styles.fields}>
          <TextInput style={field} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder={t("Other amount")} placeholderTextColor={c.text2} accessibilityLabel={`Amount in ${currency}`} />
          <TextInput style={field} value={name} onChangeText={setName} maxLength={60} placeholder={t("Name (optional)")} placeholderTextColor={c.text2} accessibilityLabel="Name" />
          <TextInput style={field} value={message} onChangeText={setMessage} maxLength={200} placeholder={t("Message (optional)")} placeholderTextColor={c.text2} accessibilityLabel="Message" />
        </View>
      </Control>
      <Row label={`Sponsor ${info.symbol}${amount || 0}`} value={status} icon={{ ios: "heart", android: "favorite", color: PINK }} onPress={pay} />
      <Row label="Buy me a coffee" icon={{ ios: "cup.and.saucer", android: "local_cafe", color: "#B7791F" }} onPress={() => openLink(COFFEE)} />
    </Section>
  );
}

const styles = StyleSheet.create({
  fields: { paddingHorizontal: 14, gap: 8, paddingTop: 8 },
  field: { height: 48, borderRadius: radius.button, paddingHorizontal: 14, fontSize: 16 },
});
