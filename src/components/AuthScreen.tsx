import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Sparkles, Globe } from "lucide-react-native";
import {
  signInWithGoogle,
  isAuthConfigured,
  type AuthUser,
} from "../utils/auth";
import { AI_FONTS, AI_UI } from "../theme";

interface Props {
  onAuthenticated: (user: AuthUser) => void;
  onContinueOffline?: () => void;
}

export const AuthScreen: React.FC<Props> = ({ onAuthenticated, onContinueOffline }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await signInWithGoogle();
      if (res.ok) {
        onAuthenticated(res.data);
      } else {
        setError(res.error);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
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

        <Text style={styles.desc}>
          Sign in with your Google account to sync your chats, tasks, and memories across devices.
        </Text>

        {!isAuthConfigured && (
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>
              Supabase Auth env vars are not set in this build. Continue in Guest Mode and add your
              API key in Settings.
            </Text>
          </View>
        )}

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.primaryBtn, (!isAuthConfigured || loading) && { opacity: 0.65 }]}
          accessibilityRole="button"
          accessibilityLabel="Continue with Google"
          onPress={handleGoogleSignIn}
          disabled={!isAuthConfigured || loading}
        >
          {loading ? (
            <ActivityIndicator color={AI_UI.primaryText} />
          ) : (
            <View style={styles.btnInner}>
              <Globe size={18} strokeWidth={1.8} color={AI_UI.primaryText} />
              <Text style={styles.primaryBtnText}>Continue with Google</Text>
            </View>
          )}
        </TouchableOpacity>

        {onContinueOffline && (
          <TouchableOpacity
            style={styles.secondaryBtn}
            accessibilityRole="button"
            onPress={onContinueOffline}
          >
            <Text style={styles.secondaryBtnText}>Continue in Guest Mode</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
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
    marginBottom: 16,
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
  desc: {
    color: AI_UI.textSoft,
    fontSize: 14,
    fontFamily: AI_FONTS.regular,
    lineHeight: 20,
    marginBottom: 20,
  },
  warningBox: {
    backgroundColor: AI_UI.cardBg,
    borderColor: AI_UI.cardBorder,
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
  },
  warningText: {
    color: AI_UI.mutedGlass,
    fontSize: 12,
    fontFamily: AI_FONTS.regular,
    lineHeight: 17,
  },
  errorText: {
    color: AI_UI.danger,
    fontSize: 13,
    fontFamily: AI_FONTS.regular,
    marginBottom: 12,
  },
  primaryBtn: {
    backgroundColor: AI_UI.primaryBg,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
  },
  btnInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  primaryBtnText: {
    color: AI_UI.primaryText,
    fontFamily: AI_FONTS.semi,
    fontSize: 15,
  },
  secondaryBtn: {
    backgroundColor: AI_UI.pillBg,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 10,
  },
  secondaryBtnText: {
    color: AI_UI.textSoft,
    fontFamily: AI_FONTS.medium,
    fontSize: 13,
  },
});
