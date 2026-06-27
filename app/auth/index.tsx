import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useFinance, UserRole } from "@/lib/lpdms-store";

export default function AuthScreen() {
  const { registerUser, loginUser, databaseStatus } = useFinance();
  
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [role, setRole] = useState<UserRole>("customer");
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Error", "Please fill in email and password.");
      return;
    }

    if (mode === "register") {
      if (!fullName.trim() || !phone.trim() || !address.trim()) {
        Alert.alert("Error", "Please fill in all details including phone and address.");
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === "register") {
        await registerUser({
          name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          address: address.trim(),
          role,
        }, password);
        Alert.alert("Success", "Account created successfully!");
      } else {
        await loginUser(email.trim(), password);
      }
      router.replace("/(tabs)");
    } catch (error: any) {
      Alert.alert("Authentication Failed", error.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboardView}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          
          <View style={styles.brandContainer}>
            <View style={styles.logoCircle}>
              <Ionicons name="water" size={38} color="#FFFFFF" />
            </View>
            <Text style={styles.brandName}>Quick & Wash</Text>
            <Text style={styles.brandSub}>Laundry Pickup & Delivery System</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.tabContainer}>
              <Pressable
                onPress={() => setMode("login")}
                style={[styles.tab, mode === "login" && styles.tabActive]}
              >
                <Text style={[styles.tabText, mode === "login" && styles.tabTextActive]}>Sign In</Text>
              </Pressable>
              <Pressable
                onPress={() => setMode("register")}
                style={[styles.tab, mode === "register" && styles.tabActive]}
              >
                <Text style={[styles.tabText, mode === "register" && styles.tabTextActive]}>Register</Text>
              </Pressable>
            </View>

            {mode === "register" && (
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Full Name</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons name="person-outline" size={20} color="#7B8794" style={styles.inputIcon} />
                  <TextInput
                    placeholder="e.g. Juan Dela Cruz"
                    placeholderTextColor="#A0AEC0"
                    style={styles.input}
                    value={fullName}
                    onChangeText={setFullName}
                  />
                </View>
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email Address</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="mail-outline" size={20} color="#7B8794" style={styles.inputIcon} />
                <TextInput
                  placeholder="e.g. juan@gmail.com"
                  placeholderTextColor="#A0AEC0"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="lock-closed-outline" size={20} color="#7B8794" style={styles.inputIcon} />
                <TextInput
                  placeholder="Enter secure password"
                  placeholderTextColor="#A0AEC0"
                  secureTextEntry
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                />
              </View>
            </View>

            {mode === "register" && (
              <>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Phone Number</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="call-outline" size={20} color="#7B8794" style={styles.inputIcon} />
                    <TextInput
                      placeholder="e.g. 09171234567"
                      placeholderTextColor="#A0AEC0"
                      keyboardType="phone-pad"
                      style={styles.input}
                      value={phone}
                      onChangeText={setPhone}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Pickup/Delivery Address</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="location-outline" size={20} color="#7B8794" style={styles.inputIcon} />
                    <TextInput
                      placeholder="Street, Barangay, City, Postal Code"
                      placeholderTextColor="#A0AEC0"
                      multiline
                      numberOfLines={2}
                      style={[styles.input, styles.textArea]}
                      value={address}
                      onChangeText={setAddress}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Select System Role</Text>
                  <Text style={styles.subLabel}>Choose how you will interact with the system:</Text>
                  <View style={styles.roleGrid}>
                    <RoleCard
                      selected={role === "customer"}
                      roleName="Customer"
                      icon="people"
                      onPress={() => setRole("customer")}
                    />
                    <RoleCard
                      selected={role === "rider"}
                      roleName="Rider"
                      icon="bicycle"
                      onPress={() => setRole("rider")}
                    />
                    <RoleCard
                      selected={role === "staff"}
                      roleName="Laundry Staff"
                      icon="water"
                      onPress={() => setRole("staff")}
                    />
                    <RoleCard
                      selected={role === "admin"}
                      roleName="Admin"
                      icon="shield-checkmark"
                      onPress={() => setRole("admin")}
                    />
                  </View>
                </View>
              </>
            )}

            <Pressable
              style={[styles.primaryButton, loading && styles.primaryButtonDisabled]}
              onPress={handleSubmit}
              disabled={loading}
            >
              <Text style={styles.primaryButtonText}>
                {loading ? "Processing..." : mode === "login" ? "Sign In" : "Register Account"}
              </Text>
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
            </Pressable>

            <Text style={styles.dbStatus}>
              {databaseStatus === "local"
                ? "🔒 Secure local database mode enabled (No internet required)"
                : "🌐 Cloud database mode enabled (Supabase)"}
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function RoleCard({
  selected,
  roleName,
  icon,
  onPress,
}: {
  selected: boolean;
  roleName: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.roleCard, selected && styles.roleCardActive]}
    >
      <Ionicons name={icon} size={22} color={selected ? "#FFFFFF" : "#0F52BA"} />
      <Text style={[styles.roleText, selected && styles.roleTextActive]}>{roleName}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F0F4F8",
  },
  keyboardView: {
    flex: 1,
  },
  scrollContainer: {
    padding: 24,
    paddingBottom: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  brandContainer: {
    alignItems: "center",
    marginVertical: 24,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#0F52BA",
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#0F52BA",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    marginBottom: 12,
  },
  brandName: {
    fontSize: 28,
    fontWeight: "900",
    color: "#0D2B3E",
    letterSpacing: 0.5,
  },
  brandSub: {
    fontSize: 14,
    color: "#566579",
    marginTop: 4,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    width: "100%",
    padding: 20,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#EDF2F7",
    borderRadius: 8,
    padding: 4,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 6,
  },
  tabActive: {
    backgroundColor: "#FFFFFF",
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#718096",
  },
  tabTextActive: {
    color: "#0F52BA",
    fontWeight: "700",
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#4A5568",
    marginBottom: 6,
  },
  subLabel: {
    fontSize: 11,
    color: "#718096",
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderColor: "#E2E8F0",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: "#F7FAFC",
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: 44,
    color: "#2D3748",
    fontSize: 14,
  },
  textArea: {
    height: 60,
    paddingTop: 10,
    textAlignVertical: "top",
  },
  roleGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  roleCard: {
    flexBasis: "48%",
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderColor: "#E2E8F0",
    borderWidth: 1,
    borderRadius: 8,
    gap: 8,
    backgroundColor: "#FFFFFF",
  },
  roleCardActive: {
    backgroundColor: "#0F52BA",
    borderColor: "#0F52BA",
  },
  roleText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#4A5568",
  },
  roleTextActive: {
    color: "#FFFFFF",
  },
  primaryButton: {
    backgroundColor: "#0F52BA",
    borderRadius: 8,
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
    elevation: 2,
  },
  primaryButtonDisabled: {
    backgroundColor: "#A0AEC0",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  dbStatus: {
    textAlign: "center",
    fontSize: 10,
    color: "#718096",
    marginTop: 16,
    lineHeight: 14,
  },
});
