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
import { AI_FONTS, AI_UI } from "../theme";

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
            <Sparkles size={24} strokeWidth={1.8} color={AI_UI.accentBlue} />
          </View>
          <View>
            <Text style={styles.title}>RIYA AI</Text>
            <Text style={styles.subtitle}>Personal AI Assistant</Text>
          </View>
        </View>

        {!isAuthConfigured && (
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>
              Supabase Auth env vars are not set in this build. You can continue in Guest / Local
              Mode.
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
          <Mail size={18} strokeWidth={1.8} color={AI_UI.muted} />
          <TextInput
            style={styles.input}
            placeholder="Email address"
            placeholderTextColor={AI_UI.muted}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
        </View>

        <View style={styles.inputWrap}>
          <Lock size={18} strokeWidth={1.8} color={AI_UI.muted} />
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor={AI_UI.muted}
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
            <ActivityIndicator color={AI_UI.primaryText} />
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
    backgroundColor: AI_UI.bg,
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: AI_UI.dialogBg,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: AI_UI.border,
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
    borderRadius: 16,
    backgroundColor: AI_UI.panel,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: AI_UI.border,
  },
  title: {
    fontSize: 22,
    fontFamily: AI_FONTS.bold,
    color: AI_UI.text,
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: AI_FONTS.regular,
    color: AI_UI.muted,
  },
  warningBox: {
    backgroundColor: AI_UI.cardBg,
    borderColor: AI_UI.cardBorder,
    borderWidth: 1,
    borderRadius: 18,
    padding: 12,
    marginBottom: 16,
    gap: 10,
  },
  warningText: {
    color: AI_UI.mutedGlass,
    fontSize: 12,
    fontFamily: AI_FONTS.regular,
    lineHeight: 17,
  },
  tabRow: {
    flexDirection: "row",
    backgroundColor: AI_UI.pillBg,
    borderRadius: 999,
    padding: 4,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 9,
    alignItems: "center",
    borderRadius: 999,
  },
  tabActive: {
    backgroundColor: AI_UI.pillActiveBg,
  },
  tabText: {
    color: AI_UI.muted,
    fontFamily: AI_FONTS.semi,
    fontSize: 14,
  },
  tabTextActive: {
    color: AI_UI.pillActiveText,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AI_UI.pillBg,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    marginBottom: 12,
    gap: 10,
  },
  input: {
    flex: 1,
    color: AI_UI.text,
    fontFamily: AI_FONTS.regular,
    paddingVertical: 12,
    fontSize: 15,
  },
  errorText: {
    color: AI_UI.danger,
    fontSize: 13,
    fontFamily: AI_FONTS.regular,
    marginBottom: 10,
  },
  noticeText: {
    color: AI_UI.accentBlue,
    fontSize: 13,
    fontFamily: AI_FONTS.regular,
    marginBottom: 10,
  },
  primaryBtn: {
    backgroundColor: AI_UI.primaryBg,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  primaryBtnText: {
    color: AI_UI.primaryText,
    fontFamily: AI_FONTS.semi,
    fontSize: 15,
  },
  secondaryBtn: {
    backgroundColor: AI_UI.primaryBg,
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: "center",
  },
  secondaryBtnText: {
    color: AI_UI.primaryText,
    fontFamily: AI_FONTS.semi,
    fontSize: 13,
  },
  linkBtn: {
    marginTop: 14,
    alignItems: "center",
  },
  linkText: {
    color: AI_UI.muted,
    fontSize: 13,
    fontFamily: AI_FONTS.regular,
  },
});
