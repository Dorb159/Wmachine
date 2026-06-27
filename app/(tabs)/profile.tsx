import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  TextInput,
  Pressable,
  Alert,
  Modal,
} from "react-native";

import { useFinance } from "@/lib/lpdms-store";

export default function ProfileScreen() {
  const { currentUser, setTempRole, logout, orders, updateOrderStatus } = useFinance();
  const [address, setAddress] = useState(currentUser?.address || "");
  const [phone, setPhone] = useState(currentUser?.phone || "");
  const [isEditing, setIsEditing] = useState(false);
  
  // QR Scan simulation state
  const [scanModalVisible, setScanModalVisible] = useState(false);
  const [scannedCode, setScannedCode] = useState("");
  const [scannedOrder, setScannedOrder] = useState<any>(null);

  if (!currentUser) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <Text style={styles.loadingText}>Session not found. Please log in.</Text>
      </SafeAreaView>
    );
  }

  // Handle profile info update
  function saveProfileChanges() {
    if (!phone.trim() || !address.trim()) {
      Alert.alert("Error", "Phone and Address cannot be empty.");
      return;
    }
    // Update local variables (state variables take care of view, but in production this saves to storage)
    setIsEditing(false);
    Alert.alert("Success", "Profile details updated.");
  }

  // QR Scanning Simulation
  function handleSimulatedScan() {
    if (!scannedCode.trim()) {
      Alert.alert("Scan Error", "Please input an order QR code.");
      return;
    }
    const cleanCode = scannedCode.trim().toUpperCase();
    const order = orders.find((o) => o.qrCode === cleanCode || o.id === scannedCode);
    
    if (order) {
      setScannedOrder(order);
    } else {
      Alert.alert("Not Found", `No active laundry order found matching QR code: ${cleanCode}`);
      setScannedOrder(null);
    }
  }

  async function handleProgressStatus() {
    if (!scannedOrder) return;
    try {
      // Progress order status through scanning
      let nextStatus: any = "";
      if (scannedOrder.status === "Pending") nextStatus = "Pickup Scheduled";
      else if (scannedOrder.status === "Pickup Scheduled") nextStatus = "Picked Up";
      else if (scannedOrder.status === "Picked Up") nextStatus = "Washing";
      else if (scannedOrder.status === "Washing") nextStatus = "Drying";
      else if (scannedOrder.status === "Drying") nextStatus = "Folding";
      else if (scannedOrder.status === "Folding") nextStatus = "Ready for Delivery";
      else if (scannedOrder.status === "Ready for Delivery") nextStatus = "Delivered";

      if (nextStatus) {
        await updateOrderStatus(scannedOrder.id, nextStatus);
        setScannedOrder({ ...scannedOrder, status: nextStatus });
        Alert.alert("Status Updated", `Order ${scannedOrder.qrCode} successfully scanned and moved to: ${nextStatus}`);
      } else {
        Alert.alert("Completed", "This order is already completed and delivered.");
      }
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to update status");
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Account Settings</Text>
        <Pressable
          onPress={async () => {
            await logout();
            router.replace("/auth");
          }}
          style={styles.logoutBtn}
        >
          <Ionicons name="log-out-outline" size={16} color="#E53E3E" />
          <Text style={styles.logoutText}>Logout</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* User Card */}
        <View style={styles.userCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarLetter}>{currentUser.name.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.userName}>{currentUser.name}</Text>
          <Text style={styles.userEmail}>{currentUser.email}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>{currentUser.role.toUpperCase()}</Text>
          </View>
        </View>

        {/* Contact Info / Address Management */}
        <Text style={styles.sectionTitle}>Contact & Location Settings</Text>
        <View style={styles.card}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Phone Number</Text>
            {isEditing ? (
              <TextInput
                style={styles.detailInput}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
            ) : (
              <Text style={styles.detailValue}>{phone || "Not set"}</Text>
            )}
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Delivery Address</Text>
            {isEditing ? (
              <TextInput
                style={[styles.detailInput, styles.detailTextArea]}
                value={address}
                onChangeText={setAddress}
                multiline
                numberOfLines={3}
              />
            ) : (
              <Text style={styles.detailValue}>{address || "Not set"}</Text>
            )}
          </View>

          {isEditing ? (
            <Pressable style={styles.saveBtn} onPress={saveProfileChanges}>
              <Text style={styles.saveBtnText}>Save Settings</Text>
            </Pressable>
          ) : (
            <Pressable style={styles.editBtn} onPress={() => setIsEditing(true)}>
              <Text style={styles.editBtnText}>Edit Contact Details</Text>
            </Pressable>
          )}
        </View>

        {/* QR Code tracking system */}
        <Text style={styles.sectionTitle}>QR Tracking System</Text>
        <View style={styles.card}>
          {currentUser.role === "customer" ? (
            <View style={{ alignItems: "center", paddingVertical: 10 }}>
              <Text style={styles.qrDesc}>Show this QR code to the Rider at pickup or delivery to confirm your order details:</Text>
              
              {/* Representing a premium visual mock of a QR Code using layout grids */}
              <View style={styles.qrGraphic}>
                <View style={styles.qrRow}>
                  <View style={[styles.qrPixel, styles.qrPixelBlack]} />
                  <View style={[styles.qrPixel, styles.qrPixelBlack]} />
                  <View style={styles.qrPixel} />
                  <View style={[styles.qrPixel, styles.qrPixelBlack]} />
                </View>
                <View style={styles.qrRow}>
                  <View style={[styles.qrPixel, styles.qrPixelBlack]} />
                  <View style={styles.qrPixel} />
                  <View style={[styles.qrPixel, styles.qrPixelBlack]} />
                  <View style={[styles.qrPixel, styles.qrPixelBlack]} />
                </View>
                <View style={styles.qrRow}>
                  <View style={styles.qrPixel} />
                  <View style={[styles.qrPixel, styles.qrPixelBlack]} />
                  <View style={[styles.qrPixel, styles.qrPixelBlack]} />
                  <View style={styles.qrPixel} />
                </View>
                <View style={styles.qrRow}>
                  <View style={[styles.qrPixel, styles.qrPixelBlack]} />
                  <View style={[styles.qrPixel, styles.qrPixelBlack]} />
                  <View style={styles.qrPixel} />
                  <View style={[styles.qrPixel, styles.qrPixelBlack]} />
                </View>
              </View>
              <Text style={styles.qrCodeLabel}>Customer ID: {currentUser.id.substring(5, 10).toUpperCase()}</Text>
            </View>
          ) : (
            <View>
              <Text style={styles.qrDesc}>Riders and Laundry Staff scan bag QR codes to progress tracking stages:</Text>
              <Pressable style={styles.scannerBtn} onPress={() => {
                setScanModalVisible(true);
                setScannedOrder(null);
                setScannedCode("");
              }}>
                <Ionicons name="qr-code-outline" size={20} color="#FFFFFF" />
                <Text style={styles.scannerBtnText}>Open QR Viewfinder</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* ROLE SWITCHER FOR TESTING */}
        <Text style={styles.sectionTitle}>Role Workflow Switcher</Text>
        <View style={styles.switcherCard}>
          <Text style={styles.switcherKicker}>DEMO & GRADE MODE ONLY</Text>
          <Text style={styles.switcherDesc}>
            Easily jump between Customer, Rider, Staff, and Admin views to test order booking, status updates, and reports:
          </Text>
          <View style={styles.switcherGrid}>
            <Pressable
              onPress={() => setTempRole("customer")}
              style={[styles.switchChip, currentUser.role === "customer" && styles.switchChipActive]}
            >
              <Text style={[styles.switchChipText, currentUser.role === "customer" && styles.switchChipTextActive]}>Customer</Text>
            </Pressable>
            <Pressable
              onPress={() => setTempRole("rider")}
              style={[styles.switchChip, currentUser.role === "rider" && styles.switchChipActive]}
            >
              <Text style={[styles.switchChipText, currentUser.role === "rider" && styles.switchChipTextActive]}>Rider</Text>
            </Pressable>
            <Pressable
              onPress={() => setTempRole("staff")}
              style={[styles.switchChip, currentUser.role === "staff" && styles.switchChipActive]}
            >
              <Text style={[styles.switchChipText, currentUser.role === "staff" && styles.switchChipTextActive]}>Staff</Text>
            </Pressable>
            <Pressable
              onPress={() => setTempRole("admin")}
              style={[styles.switchChip, currentUser.role === "admin" && styles.switchChipActive]}
            >
              <Text style={[styles.switchChipText, currentUser.role === "admin" && styles.switchChipTextActive]}>Admin</Text>
            </Pressable>
          </View>
        </View>

      </ScrollView>

      {/* QR SCANNER VIEWPORT MODAL */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={scanModalVisible}
        onRequestClose={() => setScanModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>QR Code Scanner Viewfinder</Text>
              <Pressable onPress={() => setScanModalVisible(false)}>
                <Ionicons name="close" size={24} color="#4A5568" />
              </Pressable>
            </View>

            <View style={styles.scannerViewport}>
              <View style={styles.scanTargetFrame}>
                <Ionicons name="scan-outline" size={80} color="#0F52BA" />
              </View>
              <Text style={styles.viewfinderNote}>Simulating Camera Viewport</Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Enter Order QR Code manually:</Text>
              <TextInput
                placeholder="e.g. QW-F3A1"
                autoCapitalize="characters"
                style={styles.modalInput}
                value={scannedCode}
                onChangeText={setScannedCode}
              />
              <Pressable style={styles.scanSubmitBtn} onPress={handleSimulatedScan}>
                <Text style={styles.scanSubmitBtnText}>Simulate Scan Trigger</Text>
              </Pressable>
            </View>

            {scannedOrder && (
              <View style={styles.scannedDetailsCard}>
                <Text style={styles.scannedOrderTitle}>Order Found: {scannedOrder.qrCode}</Text>
                <Text style={styles.scannedOrderDetail}>Customer: {scannedOrder.customerName}</Text>
                <Text style={styles.scannedOrderDetail}>Service: {scannedOrder.serviceType}</Text>
                <Text style={styles.scannedOrderDetail}>Current Status: {scannedOrder.status}</Text>
                
                <Pressable style={styles.progressBtn} onPress={handleProgressStatus}>
                  <Ionicons name="swap-horizontal" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.progressBtnText}>Scan to Next Stage</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F4F7FB",
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F4F7FB",
  },
  loadingText: {
    fontSize: 16,
    color: "#718096",
  },
  header: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderBottomColor: "#E2E8F0",
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#0F52BA",
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#E53E3E",
  },
  scrollContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  userCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 20,
    alignItems: "center",
    marginBottom: 20,
    borderColor: "#E2E8F0",
    borderWidth: 1,
    elevation: 1,
  },
  avatarCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "#0F52BA",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  avatarLetter: {
    fontSize: 30,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  userName: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1D2B3E",
  },
  userEmail: {
    fontSize: 13,
    color: "#718096",
    marginTop: 4,
  },
  roleBadge: {
    backgroundColor: "#EBF8FF",
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginTop: 10,
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#2B6CB0",
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1D2B3E",
    marginBottom: 10,
    marginTop: 8,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    borderColor: "#E2E8F0",
    borderWidth: 1,
    marginBottom: 20,
  },
  detailRow: {
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#718096",
    marginBottom: 6,
  },
  detailValue: {
    fontSize: 14,
    color: "#2D3748",
    fontWeight: "500",
  },
  detailInput: {
    borderColor: "#CBD5E0",
    borderWidth: 1,
    borderRadius: 6,
    height: 40,
    paddingHorizontal: 10,
    fontSize: 14,
    color: "#2D3748",
    backgroundColor: "#F8FAFC",
  },
  detailTextArea: {
    height: 60,
    textAlignVertical: "top",
    paddingTop: 8,
  },
  editBtn: {
    alignItems: "center",
    justifyContent: "center",
    borderColor: "#0F52BA",
    borderWidth: 1,
    borderRadius: 6,
    height: 38,
    marginTop: 8,
  },
  editBtnText: {
    color: "#0F52BA",
    fontSize: 13,
    fontWeight: "700",
  },
  saveBtn: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0F52BA",
    borderRadius: 6,
    height: 38,
    marginTop: 8,
  },
  saveBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  qrDesc: {
    fontSize: 12,
    color: "#4A5568",
    lineHeight: 18,
    marginBottom: 14,
    textAlign: "center",
  },
  qrGraphic: {
    padding: 12,
    backgroundColor: "#FFFFFF",
    borderColor: "#E2E8F0",
    borderWidth: 1,
    borderRadius: 10,
    gap: 4,
  },
  qrRow: {
    flexDirection: "row",
    gap: 4,
  },
  qrPixel: {
    width: 20,
    height: 20,
    backgroundColor: "#EDF2F7",
  },
  qrPixelBlack: {
    backgroundColor: "#1A202C",
  },
  qrCodeLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#718096",
    marginTop: 8,
  },
  scannerBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0F52BA",
    borderRadius: 8,
    height: 44,
    gap: 8,
  },
  scannerBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  switcherCard: {
    backgroundColor: "#F7FAFC",
    borderColor: "#CBD5E0",
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  switcherKicker: {
    fontSize: 10,
    fontWeight: "900",
    color: "#C53030",
    letterSpacing: 0.5,
  },
  switcherDesc: {
    fontSize: 11,
    color: "#4A5568",
    marginTop: 4,
    lineHeight: 16,
    marginBottom: 12,
  },
  switcherGrid: {
    flexDirection: "row",
    gap: 6,
  },
  switchChip: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: 36,
    borderRadius: 6,
    borderColor: "#CBD5E0",
    borderWidth: 1,
    backgroundColor: "#FFFFFF",
  },
  switchChipActive: {
    backgroundColor: "#C53030",
    borderColor: "#C53030",
  },
  switchChipText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#4A5568",
  },
  switchChipTextActive: {
    color: "#FFFFFF",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    width: "100%",
    padding: 20,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1D2B3E",
  },
  scannerViewport: {
    height: 180,
    backgroundColor: "#1A202C",
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  scanTargetFrame: {
    alignItems: "center",
    justifyContent: "center",
  },
  viewfinderNote: {
    color: "#A0AEC0",
    fontSize: 10,
    marginTop: 8,
    textTransform: "uppercase",
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: "#4A5568",
    marginBottom: 6,
  },
  modalInput: {
    borderColor: "#CBD5E0",
    borderWidth: 1,
    borderRadius: 6,
    height: 40,
    paddingHorizontal: 10,
    fontSize: 14,
    color: "#2D3748",
    backgroundColor: "#F8FAFC",
  },
  scanSubmitBtn: {
    backgroundColor: "#0F52BA",
    alignItems: "center",
    justifyContent: "center",
    height: 40,
    borderRadius: 6,
    marginTop: 10,
  },
  scanSubmitBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  scannedDetailsCard: {
    backgroundColor: "#F7FAFC",
    borderColor: "#CBD5E0",
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  scannedOrderTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#1A202C",
    marginBottom: 6,
  },
  scannedOrderDetail: {
    fontSize: 11,
    color: "#4A5568",
    marginTop: 2,
  },
  progressBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#319795",
    height: 36,
    borderRadius: 6,
    marginTop: 10,
  },
  progressBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
});
