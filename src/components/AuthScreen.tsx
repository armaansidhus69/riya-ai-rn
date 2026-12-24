import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Sparkles, Mail, Lock } from "lucide-react-native";
import {
  signInWithEmail,
  signUpWithEmail,
  resendConfirmation,
  isAuthConfigured,
  type AuthUser,
} from "../utils/auth";
import { THEME } from "../theme";

interface Props {
  onAuthenticated: (user: AuthUser) => void;
  onContinueOffline?: () => void;
}

export const AuthScreen: React.FC<Props> = ({ onAuthenticated, onContinueOffline }) => {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    setNotice(null);
    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "signin") {
        const res = await signInWithEmail(email, password);
        if (res.ok) {
          onAuthenticated(res.data);
        } else {
          setError(res.error);
        }
      } else {
        const res = await signUpWithEmail(email, password);
        if (res.ok) {
          if (res.data.kind === "authenticated") {
            onAuthenticated({ id: res.data.userId, email: email.trim() });
          } else if (res.data.kind === "already_registered") {
            setError("That email is already registered. Log in instead.");
          } else {
            setNotice(`Confirmation email sent to ${res.data.email}. Check your inbox, then log in.`);
            setMode("signin");
          }
        } else {
          setError(res.error);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      setError("Enter your email first to resend confirmation.");
      return;
    }
    setLoading(true);
    const res = await resendConfirmation(email);
    setLoading(false);
    if (res.ok) {
      setNotice("Confirmation email resent. Check your inbox.");
    } else {
      setError(res.error);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.card}>
        <View style={styles.logoRow}>
          <View style={styles.logoBadge}>
            <Sparkles size={26} color={THEME.cyan} />
          </View>
          <View>
            <Text style={styles.title}>RIYA AI</Text>
            <Text style={styles.subtitle}>Personal AI Assistant</Text>
          </View>
        </View>

        {!isAuthConfigured && (
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>
              Supabase Auth env vars (EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY) are
              not set in this build.
            </Text>
            {onContinueOffline && (
              <TouchableOpacity style={styles.secondaryBtn} onPress={onContinueOffline}>
                <Text style={styles.secondaryBtnText}>Continue in Guest / Local Mode</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={styles.tabRow}>
          <TouchableOpacity
            style={[styles.tab, mode === "signin" && styles.tabActive]}
            onPress={() => {
              setMode("signin");
              setError(null);
            }}
          >
            <Text style={[styles.tabText, mode === "signin" && styles.tabTextActive]}>Sign In</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, mode === "signup" && styles.tabActive]}
            onPress={() => {
              setMode("signup");
              setError(null);
            }}
          >
            <Text style={[styles.tabText, mode === "signup" && styles.tabTextActive]}>Sign Up</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.inputWrap}>
          <Mail size={18} color={THEME.textDim} />
          <TextInput
            style={styles.input}
            placeholder="Email address"
            placeholderTextColor={THEME.textDim}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
        </View>

        <View style={styles.inputWrap}>
          <Lock size={18} color={THEME.textDim} />
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor={THEME.textDim}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
        </View>

        {error && <Text style={styles.errorText}>{error}</Text>}
        {notice && <Text style={styles.noticeText}>{notice}</Text>}

        <TouchableOpacity
          style={[styles.primaryBtn, loading && { opacity: 0.6 }]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#030712" />
          ) : (
            <Text style={styles.primaryBtnText}>
              {mode === "signin" ? "Sign In" : "Create Account"}
            </Text>
          )}
        </TouchableOpacity>

        {mode === "signin" && (
          <TouchableOpacity onPress={handleResend} style={styles.linkBtn}>
            <Text style={styles.linkText}>Resend confirmation email</Text>
          </TouchableOpacity>
        )}
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.bg,
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: THEME.surface,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: THEME.cyanSoft,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(6, 182, 212, 0.35)",
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: THEME.text,
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 13,
    color: THEME.textMuted,
  },
  warningBox: {
    backgroundColor: "rgba(245, 158, 11, 0.12)",
    borderColor: "rgba(245, 158, 11, 0.35)",
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    gap: 10,
  },
  warningText: {
    color: "#fbbf24",
    fontSize: 12,
    lineHeight: 17,
  },
  tabRow: {
    flexDirection: "row",
    backgroundColor: THEME.bg,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 9,
    alignItems: "center",
    borderRadius: 9,
  },
  tabActive: {
    backgroundColor: THEME.cyanSoft,
  },
  tabText: {
    color: THEME.textMuted,
    fontWeight: "600",
    fontSize: 14,
  },
  tabTextActive: {
    color: THEME.cyan,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.bg,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
    gap: 10,
  },
  input: {
    flex: 1,
    color: THEME.text,
    paddingVertical: 12,
    fontSize: 15,
  },
  errorText: {
    color: THEME.rose,
    fontSize: 13,
    marginBottom: 10,
  },
  noticeText: {
    color: THEME.emerald,
    fontSize: 13,
    marginBottom: 10,
  },
  primaryBtn: {
    backgroundColor: THEME.cyan,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  primaryBtnText: {
    color: "#030712",
    fontWeight: "700",
    fontSize: 15,
  },
  secondaryBtn: {
    backgroundColor: THEME.cyanSoft,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  secondaryBtnText: {
    color: THEME.cyan,
    fontWeight: "600",
    fontSize: 13,
  },
  linkBtn: {
    marginTop: 14,
    alignItems: "center",
  },
  linkText: {
    color: THEME.textMuted,
    fontSize: 13,
  },
});
