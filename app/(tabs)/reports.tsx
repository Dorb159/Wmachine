import { Ionicons } from "@expo/vector-icons";
import { useState, useMemo } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
  TextInput,
  Alert,
  Platform,
} from "react-native";
import * as Sharing from "expo-sharing";
import * as Print from "expo-print";

import { useFinance, formatCurrency } from "@/lib/lpdms-store";

export default function ReportsScreen() {
  const { currentUser, orders, inventory, updateInventoryQty, addAuditLog } = useFinance();

  // QC report states
  const [qcOrderCode, setQcOrderCode] = useState("");
  const [qcNotes, setQcNotes] = useState("");

  // Generate analytics based on orders (Top level)
  const serviceCounts = useMemo(() => {
    const counts = { "Wash & Fold": 0, "Wash & Dry": 0, "Dry Cleaning": 0, "Ironing": 0 };
    orders.forEach((o) => {
      if (counts[o.serviceType] !== undefined) counts[o.serviceType]++;
    });
    return counts;
  }, [orders]);

  if (!currentUser) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <Text style={styles.loadingText}>Session not found. Please log in.</Text>
      </SafeAreaView>
    );
  }

  // ----------------------------------------------------
  // HTML GENERATION FOR BUSINESS PDF REPORTS
  // ----------------------------------------------------
  async function generatePDFReport() {
    const totalOrders = orders.length;
    const completedOrders = orders.filter((o) => o.status === "Delivered");
    const revenue = orders.filter((o) => o.isPaid || o.status === "Delivered").reduce((sum, o) => sum + o.estimatedCost, 0);
    const dateStr = new Date().toLocaleDateString("en-PH", { dateStyle: "long" });

    const orderRows = orders.map(o => `
      <tr>
        <td>${o.qrCode}</td>
        <td>${o.customerName}</td>
        <td>${o.serviceType}</td>
        <td>${o.status}</td>
        <td>₱${o.estimatedCost}</td>
      </tr>
    `).join("");

    const htmlContent = `
      <html>
        <head>
          <style>
            body { font-family: sans-serif; padding: 30px; color: #2D3748; }
            h1 { color: #0F52BA; font-size: 24px; border-bottom: 2px solid #0F52BA; padding-bottom: 10px; }
            .meta { margin-bottom: 20px; font-size: 12px; color: #718096; }
            .stat-grid { display: flex; gap: 15px; margin-bottom: 25px; }
            .stat-card { flex: 1; padding: 15px; border: 1px solid #E2E8F0; border-radius: 8px; text-align: center; }
            .stat-val { font-size: 20px; font-weight: bold; color: #0F52BA; margin-top: 5px; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th { background: #0F52BA; color: white; padding: 10px; text-align: left; font-size: 12px; }
            td { padding: 10px; border-bottom: 1px solid #E2E8F0; font-size: 12px; }
            tr:nth-child(even) { background: #F7FAFC; }
          </style>
        </head>
        <body>
          <h1>Quick & Wash - Business Performance Report</h1>
          <div class="meta">Generated on: ${dateStr} | Operator: Admin Console</div>
          
          <div class="stat-grid">
            <div class="stat-card">
              <div>Total Orders</div>
              <div class="stat-val">${totalOrders}</div>
            </div>
            <div class="stat-card">
              <div>Completed Cycles</div>
              <div class="stat-val">${completedOrders.length}</div>
            </div>
            <div class="stat-card">
              <div>Total Revenue</div>
              <div class="stat-val">₱${revenue.toLocaleString()}</div>
            </div>
          </div>

          <h2>Full Order Ledger</h2>
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Customer</th>
                <th>Service Type</th>
                <th>Status</th>
                <th>Cost</th>
              </tr>
            </thead>
            <tbody>
              ${orderRows}
            </tbody>
          </table>
        </body>
      </html>
    `;

    try {
      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      await addAuditLog(`Generated business PDF report`);
      if (Platform.OS !== "web") {
        await Sharing.shareAsync(uri);
      } else {
        Alert.alert("Success", "PDF Report compiled successfully!");
      }
    } catch (e: any) {
      Alert.alert("Failed", e.message || "Could not generate PDF");
    }
  }

  // ----------------------------------------------------
  // ROLE RENDER VIEWS
  // ----------------------------------------------------

  // 1. Customer View: Loyalty & Rewards Hub
  const renderCustomerRewards = () => {
    const customerOrders = orders.filter((o) => o.customerId === currentUser.id);
    const pointsHistory = customerOrders.filter((o) => o.status === "Delivered");

    return (
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Rewards Summary */}
        <View style={styles.rewardsBalanceCard}>
          <Text style={styles.kickerText}>Loyalty Club</Text>
          <Text style={styles.rewardsPoints}>{currentUser.loyaltyPoints} pts</Text>
          <Text style={styles.rewardsPointsSub}>Redeem rewards at checkout: 1 pt = ₱1 discount</Text>
        </View>

        {/* Voucher Store */}
        <Text style={styles.sectionTitle}>Redeem Vouchers</Text>
        <View style={styles.vouchersContainer}>
          <View style={styles.voucherCard}>
            <View style={styles.voucherLeft}>
              <Text style={styles.voucherTitle}>₱50 OFF VOUCHER</Text>
              <Text style={styles.voucherSub}>Requires 50 points</Text>
            </View>
            <Pressable
              style={[styles.voucherRedeemBtn, currentUser.loyaltyPoints < 50 && styles.voucherRedeemBtnDisabled]}
              onPress={() => {
                if (currentUser.loyaltyPoints >= 50) {
                  Alert.alert("Code: DISC50", "Use code DISC50 when booking to get ₱50 off your laundry!");
                } else {
                  Alert.alert("Error", "Insufficient points.");
                }
              }}
            >
              <Text style={styles.voucherRedeemText}>Get Code</Text>
            </Pressable>
          </View>

          <View style={styles.voucherCard}>
            <View style={styles.voucherLeft}>
              <Text style={styles.voucherTitle}>₱100 OFF VOUCHER</Text>
              <Text style={styles.voucherSub}>Requires 100 points</Text>
            </View>
            <Pressable
              style={[styles.voucherRedeemBtn, currentUser.loyaltyPoints < 100 && styles.voucherRedeemBtnDisabled]}
              onPress={() => {
                if (currentUser.loyaltyPoints >= 100) {
                  Alert.alert("Code: DISC100", "Use code DISC100 when booking to get ₱100 off your laundry!");
                } else {
                  Alert.alert("Error", "Insufficient points.");
                }
              }}
            >
              <Text style={styles.voucherRedeemText}>Get Code</Text>
            </Pressable>
          </View>
        </View>

        {/* Points Ledger */}
        <Text style={styles.sectionTitle}>Points Earning History</Text>
        <View style={styles.listPanel}>
          {pointsHistory.map((order) => {
            const earned = Math.floor(order.estimatedCost / 10);
            return (
              <View key={order.id} style={styles.ledgerRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.ledgerTitle}>Delivered order reward</Text>
                  <Text style={styles.ledgerDate}>Order: {order.qrCode} • {order.pickupDate}</Text>
                </View>
                <Text style={styles.ledgerEarned}>+{earned} pts</Text>
              </View>
            );
          })}
          {pointsHistory.length === 0 && (
            <Text style={styles.emptyText}>Points will appear once orders are marked Delivered.</Text>
          )}
        </View>
      </ScrollView>
    );
  };

  // 2. Rider View: Earnings Hub
  const renderRiderEarnings = () => {
    const completedDeliveries = orders.filter((o) => o.riderId === currentUser.id && o.status === "Delivered");
    // Standard Rider commission: ₱50 per completed order
    const totalEarnings = completedDeliveries.length * 50;

    return (
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Earnings Card */}
        <View style={styles.earningsBalanceCard}>
          <Text style={styles.kickerText}>Rider Payout Balance</Text>
          <Text style={styles.rewardsPoints}>{formatCurrency(totalEarnings)}</Text>
          <Text style={styles.rewardsPointsSub}>Rate: ₱50 commission per successfully delivered booking</Text>
        </View>

        <Text style={styles.sectionTitle}>Delivery History ({completedDeliveries.length})</Text>
        <View style={styles.listPanel}>
          {completedDeliveries.map((order) => (
            <View key={order.id} style={styles.ledgerRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.ledgerTitle}>Completed Delivery: {order.qrCode}</Text>
                <Text style={styles.ledgerDate}>Cust: {order.customerName} • {order.pickupDate}</Text>
              </View>
              <Text style={[styles.ledgerEarned, { color: "#2B6CB0" }]}>+₱50.00</Text>
            </View>
          ))}
          {completedDeliveries.length === 0 && (
            <Text style={styles.emptyText}>No completed deliveries recorded yet.</Text>
          )}
        </View>
      </ScrollView>
    );
  };

  // 3. Laundry Staff View: QC & Inventory
  const handleQCSubmit = () => {
    if (!qcOrderCode.trim() || !qcNotes.trim()) {
      Alert.alert("Missing Fields", "Please enter order code and damage details.");
      return;
    }
    addAuditLog(`QC Alert: Damaged item reported on Order ${qcOrderCode.trim().toUpperCase()}: ${qcNotes.trim()}`);
    Alert.alert("QC Incident Saved", `Incident log recorded for Order ${qcOrderCode.trim().toUpperCase()}. Admin notified.`);
    setQcOrderCode("");
    setQcNotes("");
  };

  const renderStaffOps = () => {
    return (
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Inventory Monitoring */}
        <Text style={styles.sectionTitle}>Laundry Supplies Inventory</Text>
        <View style={styles.listPanel}>
          {inventory.map((item) => (
            <View key={item.id} style={styles.inventoryRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inventoryName}>{item.name}</Text>
                <Text style={styles.inventoryQty}>
                  Current stock: {item.quantity} {item.unit}
                </Text>
                <Text style={styles.inventoryUpdate}>Last used: {new Date(item.updatedAt).toLocaleTimeString()}</Text>
              </View>
              {/* RESTOCK BUTTONS */}
              <View style={styles.restockContainer}>
                <Pressable
                  onPress={() => updateInventoryQty(item.id, item.quantity + (item.id === "bags" || item.id === "hangers" ? 50 : 10))}
                  style={styles.restockBtn}
                >
                  <Text style={styles.restockText}>+{item.id === "bags" || item.id === "hangers" ? "50" : "10L"}</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>

        {/* Quality Control & Damaged Items Reporter */}
        <Text style={styles.sectionTitle}>QC Incident Damage Logger</Text>
        <View style={styles.card}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Order Code (e.g. QW-ABCD)</Text>
            <TextInput
              placeholder="e.g. QW-E12F"
              placeholderTextColor="#A0AEC0"
              style={styles.textInput}
              value={qcOrderCode}
              onChangeText={setQcOrderCode}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Garment Damage Details</Text>
            <TextInput
              placeholder="e.g. Stain on collar, missing button, fabric tear"
              placeholderTextColor="#A0AEC0"
              multiline
              numberOfLines={3}
              style={[styles.textInput, styles.textArea]}
              value={qcNotes}
              onChangeText={setQcNotes}
            />
          </View>
          <Pressable style={styles.primaryButton} onPress={handleQCSubmit}>
            <Text style={styles.primaryButtonText}>Save Incident Record</Text>
            <Ionicons name="warning-outline" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
          </Pressable>
        </View>
      </ScrollView>
    );
  };

  // 4. Admin View: Reports & Analytics
  const renderAdminAnalytics = () => {
    const maxVal = Math.max(...Object.values(serviceCounts), 1);

    return (
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Document Action */}
        <View style={styles.exportReportCard}>
          <View style={{ flex: 1, marginRight: 12 }}>
            <Text style={styles.exportTitle}>Performance Auditing</Text>
            <Text style={styles.exportSub}>Compile all orders into a formatted PDF business ledger for archiving or sharing.</Text>
          </View>
          <Pressable onPress={generatePDFReport} style={styles.exportBtn}>
            <Ionicons name="cloud-download-outline" size={24} color="#FFFFFF" />
            <Text style={styles.exportBtnText}>PDF Report</Text>
          </Pressable>
        </View>

        {/* Custom Visual Bar Chart for requested services */}
        <Text style={styles.sectionTitle}>Demand by Laundry Service</Text>
        <View style={styles.card}>
          {Object.entries(serviceCounts).map(([service, count]) => {
            const percentage = Math.round((count / maxVal) * 100);
            return (
              <View key={service} style={styles.chartRow}>
                <Text style={styles.chartLabel}>{service}</Text>
                <View style={styles.chartBarWrapper}>
                  <View style={[styles.chartBarFill, { width: `${percentage}%` }]} />
                  <Text style={styles.chartValue}>{count}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Customer satisfaction score tracker */}
        <Text style={styles.sectionTitle}>Reviews & Rating Distribution</Text>
        <View style={styles.listPanel}>
          {orders
            .filter((o) => o.rating)
            .map((order) => (
              <View key={order.id} style={styles.reviewItem}>
                <View style={styles.reviewHeader}>
                  <Text style={styles.reviewCustomer}>{order.customerName}</Text>
                  <View style={styles.starRow}>
                    {Array.from({ length: order.rating || 5 }).map((_, i) => (
                      <Ionicons key={i} name="star" size={14} color="#D69E2E" />
                    ))}
                  </View>
                </View>
                <Text style={styles.reviewText}>{order.review || "No comments left."}</Text>
                {order.complaints ? (
                  <View style={styles.complaintRow}>
                    <Text style={styles.complaintTitle}>⚠️ Complaint Raised:</Text>
                    <Text style={styles.complaintText}>{order.complaints}</Text>
                  </View>
                ) : null}
              </View>
            ))}
          {orders.filter((o) => o.rating).length === 0 && (
            <Text style={styles.emptyText}>No customer satisfaction reviews left yet.</Text>
          )}
        </View>
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>System Reports & Ledger</Text>
        <Text style={styles.roleSub}>Role: {currentUser.role.toUpperCase()}</Text>
      </View>

      {currentUser.role === "customer" && renderCustomerRewards()}
      {currentUser.role === "rider" && renderRiderEarnings()}
      {currentUser.role === "staff" && renderStaffOps()}
      {currentUser.role === "admin" && renderAdminAnalytics()}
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
  roleSub: {
    fontSize: 11,
    fontWeight: "700",
    color: "#718096",
    backgroundColor: "#EDF2F7",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  scrollContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  rewardsBalanceCard: {
    backgroundColor: "#0F52BA",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    elevation: 3,
    shadowColor: "#0F52BA",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  kickerText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#E2E8F0",
    textTransform: "uppercase",
  },
  rewardsPoints: {
    fontSize: 38,
    fontWeight: "900",
    color: "#FFFFFF",
    marginTop: 6,
    marginBottom: 8,
  },
  rewardsPointsSub: {
    fontSize: 12,
    color: "#E2E8F0",
    lineHeight: 18,
  },
  earningsBalanceCard: {
    backgroundColor: "#2B6CB0",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    elevation: 3,
    shadowColor: "#2B6CB0",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1D2B3E",
    marginBottom: 12,
    marginTop: 8,
  },
  vouchersContainer: {
    gap: 10,
    marginBottom: 20,
  },
  voucherCard: {
    backgroundColor: "#FFFFFF",
    borderColor: "#E2E8F0",
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  voucherLeft: {
    flex: 1,
  },
  voucherTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1A202C",
  },
  voucherSub: {
    fontSize: 11,
    color: "#718096",
    marginTop: 2,
  },
  voucherRedeemBtn: {
    backgroundColor: "#0F52BA",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
  },
  voucherRedeemBtnDisabled: {
    backgroundColor: "#A0AEC0",
  },
  voucherRedeemText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  listPanel: {
    backgroundColor: "#FFFFFF",
    borderColor: "#E2E8F0",
    borderWidth: 1,
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 20,
  },
  ledgerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderBottomColor: "#EDF2F7",
    borderBottomWidth: 1,
  },
  ledgerTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#2D3748",
  },
  ledgerDate: {
    fontSize: 11,
    color: "#718096",
    marginTop: 3,
  },
  ledgerEarned: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F52BA",
  },
  emptyText: {
    padding: 24,
    textAlign: "center",
    color: "#A0AEC0",
    fontSize: 13,
    lineHeight: 18,
  },
  inventoryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomColor: "#EDF2F7",
    borderBottomWidth: 1,
  },
  inventoryName: {
    fontSize: 14,
    fontWeight: "800",
    color: "#2D3748",
  },
  inventoryQty: {
    fontSize: 12,
    fontWeight: "600",
    color: "#0F52BA",
    marginTop: 2,
  },
  inventoryUpdate: {
    fontSize: 9,
    color: "#A0AEC0",
    marginTop: 4,
  },
  restockContainer: {
    justifyContent: "center",
  },
  restockBtn: {
    backgroundColor: "#0F52BA",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  restockText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    borderColor: "#E2E8F0",
    borderWidth: 1,
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: "#4A5568",
    marginBottom: 6,
  },
  textInput: {
    borderColor: "#E2E8F0",
    borderWidth: 1,
    borderRadius: 8,
    height: 44,
    paddingHorizontal: 12,
    fontSize: 14,
    color: "#2D3748",
    backgroundColor: "#F7FAFC",
  },
  textArea: {
    height: 80,
    paddingTop: 10,
    textAlignVertical: "top",
  },
  primaryButton: {
    backgroundColor: "#0F52BA",
    borderRadius: 8,
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  exportReportCard: {
    backgroundColor: "#2C3E50",
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  exportTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  exportSub: {
    color: "#BDC3C7",
    fontSize: 11,
    marginTop: 4,
    lineHeight: 16,
  },
  exportBtn: {
    backgroundColor: "#0F52BA",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 4,
  },
  exportBtnText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },
  chartRow: {
    marginBottom: 12,
  },
  chartLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#4A5568",
    marginBottom: 4,
  },
  chartBarWrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  chartBarFill: {
    height: 18,
    backgroundColor: "#0F52BA",
    borderRadius: 4,
  },
  chartValue: {
    fontSize: 12,
    fontWeight: "800",
    color: "#2D3748",
  },
  reviewItem: {
    padding: 14,
    borderBottomColor: "#EDF2F7",
    borderBottomWidth: 1,
  },
  reviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  reviewCustomer: {
    fontSize: 13,
    fontWeight: "700",
    color: "#2D3748",
  },
  starRow: {
    flexDirection: "row",
  },
  reviewText: {
    fontSize: 12,
    color: "#4A5568",
    lineHeight: 18,
  },
  complaintRow: {
    backgroundColor: "#FFF5F5",
    borderColor: "#FEB2B2",
    borderWidth: 1,
    padding: 8,
    borderRadius: 6,
    marginTop: 8,
  },
  complaintTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#C53030",
  },
  complaintText: {
    fontSize: 11,
    color: "#9B2C2C",
    marginTop: 2,
  },
});
