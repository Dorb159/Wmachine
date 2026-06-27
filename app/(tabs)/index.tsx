import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import { useMemo } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
} from "react-native";

import { useFinance, Order, formatCurrency, AuditLog } from "@/lib/lpdms-store";

export default function DashboardScreen() {
  const { currentUser, orders, auditLogs } = useFinance();

  if (!currentUser) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <Text style={styles.loadingText}>Session not found. Please log in again.</Text>
      </SafeAreaView>
    );
  }

  // Render dashboard based on role
  switch (currentUser.role) {
    case "customer":
      return <CustomerDashboard orders={orders} currentUser={currentUser} />;
    case "rider":
      return <RiderDashboard orders={orders} currentUser={currentUser} />;
    case "staff":
      return <StaffDashboard orders={orders} currentUser={currentUser} />;
    case "admin":
      return <AdminDashboard orders={orders} auditLogs={auditLogs} currentUser={currentUser} />;
    default:
      return <CustomerDashboard orders={orders} currentUser={currentUser} />;
  }
}

// 1. CUSTOMER DASHBOARD
function CustomerDashboard({ orders, currentUser }: { orders: Order[]; currentUser: any }) {
  const customerOrders = useMemo(() => {
    return orders.filter((o) => o.customerId === currentUser.id);
  }, [orders, currentUser.id]);

  const activeOrders = useMemo(() => {
    return customerOrders.filter((o) => o.status !== "Delivered");
  }, [customerOrders]);

  const notifications = useMemo(() => {
    // Generate simple automatic in-app alerts based on active orders
    const list: string[] = [];
    activeOrders.forEach((o) => {
      if (o.status === "Pending") {
        list.push(`Order ${o.qrCode} is awaiting rider assignment.`);
      } else if (o.status === "Pickup Scheduled") {
        list.push(`Rider ${o.riderName || "assigned"} is scheduled to pick up your laundry.`);
      } else if (o.status === "Picked Up") {
        list.push(`Rider ${o.riderName} successfully picked up your laundry bag.`);
      } else if (o.status === "Washing") {
        list.push(`Your laundry is now in the washing cycle.`);
      } else if (o.status === "Drying") {
        list.push(`Your laundry is now drying.`);
      } else if (o.status === "Folding") {
        list.push(`Laundry is being folded and packed.`);
      } else if (o.status === "Ready for Delivery") {
        list.push(`Your laundry is ready! Delivery is being arranged.`);
      }
    });

    if (list.length === 0) {
      list.push("Welcome to Quick & Wash! Ready to book your next laundry cycle?");
    }
    return list;
  }, [activeOrders]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.kicker}>Welcome back,</Text>
            <Text style={styles.title}>{currentUser.name}</Text>
          </View>
          <View style={styles.headerIcon}>
            <Ionicons name="sparkles" size={24} color="#0F52BA" />
          </View>
        </View>

        {/* Loyalty Board */}
        <View style={styles.loyaltyPanel}>
          <View style={styles.loyaltyHeader}>
            <Ionicons name="gift-outline" size={22} color="#FFFFFF" />
            <Text style={styles.loyaltyLabel}>Quick & Wash Loyalty Rewards</Text>
          </View>
          <Text style={styles.pointsValue}>{currentUser.loyaltyPoints} pts</Text>
          <Text style={styles.loyaltySub}>Earn 10 points for every 100 PHP spent. Redeem points for discount vouchers.</Text>
        </View>

        {/* In-App Notifications */}
        <Text style={styles.sectionTitle}>Status Updates & Alerts</Text>
        <View style={styles.listPanel}>
          {notifications.map((notif, index) => (
            <View key={index} style={styles.notificationRow}>
              <Ionicons name="notifications" size={20} color="#0F52BA" style={{ marginRight: 10 }} />
              <Text style={styles.notificationText}>{notif}</Text>
            </View>
          ))}
        </View>

        {/* Active Bookings Tracking */}
        <Text style={styles.sectionTitle}>Active Laundry Orders</Text>
        {activeOrders.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="shirt-outline" size={40} color="#CBD5E0" />
            <Text style={styles.emptyText}>No active laundry orders currently.</Text>
            <Link href="/bookings" asChild>
              <Pressable style={styles.inlineButton}>
                <Text style={styles.inlineButtonText}>Book a Service Now</Text>
              </Pressable>
            </Link>
          </View>
        ) : (
          <View style={styles.listPanel}>
            {activeOrders.map((order) => (
              <View key={order.id} style={styles.orderRow}>
                <View style={styles.orderMain}>
                  <Text style={styles.orderCode}>{order.qrCode}</Text>
                  <Text style={styles.orderSub}>{order.serviceType} • Est: {formatCurrency(order.estimatedCost)}</Text>
                </View>
                <View style={[styles.statusBadge, getStatusColor(order.status)]}>
                  <Text style={[styles.statusBadgeText, getStatusTextColor(order.status)]}>{order.status}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

// 2. RIDER DASHBOARD
function RiderDashboard({ orders, currentUser }: { orders: Order[]; currentUser: any }) {
  const riderTasks = useMemo(() => {
    return orders.filter((o) => o.riderId === currentUser.id && o.status !== "Delivered");
  }, [orders, currentUser.id]);

  const pickups = useMemo(() => {
    return riderTasks.filter((o) => o.status === "Pickup Scheduled" || o.status === "Pending");
  }, [riderTasks]);

  const deliveries = useMemo(() => {
    return riderTasks.filter((o) => o.status === "Ready for Delivery" || o.status === "Picked Up" || o.status === "Washing" || o.status === "Drying" || o.status === "Folding");
  }, [riderTasks]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.kicker}>Rider Portal</Text>
            <Text style={styles.title}>{currentUser.name}</Text>
          </View>
          <View style={[styles.headerIcon, { backgroundColor: "#EBF8FF" }]}>
            <Ionicons name="bicycle" size={24} color="#2B6CB0" />
          </View>
        </View>

        {/* Stats Grid */}
        <View style={styles.metricGrid}>
          <View style={styles.metricCard}>
            <Ionicons name="cube" size={22} color="#D69E2E" />
            <Text style={styles.metricValue}>{riderTasks.length}</Text>
            <Text style={styles.metricLabel}>Assigned Tasks</Text>
          </View>
          <View style={styles.metricCard}>
            <Ionicons name="location" size={22} color="#319795" />
            <Text style={styles.metricValue}>{pickups.length}</Text>
            <Text style={styles.metricLabel}>Pickups Due</Text>
          </View>
          <View style={styles.metricCard}>
            <Ionicons name="navigate" size={22} color="#0F52BA" />
            <Text style={styles.metricValue}>{deliveries.filter(d => d.status === "Ready for Delivery").length}</Text>
            <Text style={styles.metricLabel}>Deliveries Due</Text>
          </View>
        </View>

        {/* Task List */}
        <Text style={styles.sectionTitle}>Daily Tasks Queue</Text>
        {riderTasks.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="checkmark-circle-outline" size={40} color="#CBD5E0" />
            <Text style={styles.emptyText}>All tasks completed! Check bookings tab to accept jobs.</Text>
          </View>
        ) : (
          <View style={styles.listPanel}>
            {riderTasks.map((task) => (
              <View key={task.id} style={styles.taskRow}>
                <View style={styles.taskInfo}>
                  <View style={styles.taskHeaderRow}>
                    <Text style={styles.orderCode}>{task.qrCode}</Text>
                    <View style={[styles.statusBadge, getStatusColor(task.status)]}>
                      <Text style={[styles.statusBadgeText, getStatusTextColor(task.status)]}>
                        {task.status === "Pickup Scheduled" ? "PICKUP" : task.status === "Ready for Delivery" ? "DELIVERY" : task.status}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.taskCustomer}>{task.customerName}</Text>
                  <Text style={styles.taskAddress} numberOfLines={2}>
                    📍 {task.specialInstructions ? `[Instructions: ${task.specialInstructions}] ` : ""}{task.pickupDate} ({task.pickupTime})
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

// 3. LAUNDRY STAFF DASHBOARD
function StaffDashboard({ orders, currentUser }: { orders: Order[]; currentUser: any }) {
  const pendingProcessing = useMemo(() => {
    return orders.filter((o) => o.status === "Picked Up" || o.status === "Washing" || o.status === "Drying" || o.status === "Folding");
  }, [orders]);

  const stats = useMemo(() => {
    const counts = { pending: 0, washing: 0, drying: 0, folding: 0 };
    orders.forEach((o) => {
      if (o.status === "Picked Up") counts.pending++;
      else if (o.status === "Washing") counts.washing++;
      else if (o.status === "Drying") counts.drying++;
      else if (o.status === "Folding") counts.folding++;
    });
    return counts;
  }, [orders]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.kicker}>Laundry Operations</Text>
            <Text style={styles.title}>Processing Staff</Text>
          </View>
          <View style={[styles.headerIcon, { backgroundColor: "#EAF8F2" }]}>
            <Ionicons name="shirt" size={24} color="#0A7C66" />
          </View>
        </View>

        {/* Processing Stats Grid */}
        <View style={styles.metricGrid}>
          <View style={[styles.metricCard, { borderLeftColor: "#E2E8F0", borderLeftWidth: 4 }]}>
            <Text style={styles.metricValue}>{stats.pending}</Text>
            <Text style={styles.metricLabel}>Pending Weight</Text>
          </View>
          <View style={[styles.metricCard, { borderLeftColor: "#3182CE", borderLeftWidth: 4 }]}>
            <Text style={styles.metricValue}>{stats.washing}</Text>
            <Text style={styles.metricLabel}>In Washer</Text>
          </View>
          <View style={[styles.metricCard, { borderLeftColor: "#DD6B20", borderLeftWidth: 4 }]}>
            <Text style={styles.metricValue}>{stats.drying}</Text>
            <Text style={styles.metricLabel}>In Dryer</Text>
          </View>
          <View style={[styles.metricCard, { borderLeftColor: "#9F7AEA", borderLeftWidth: 4 }]}>
            <Text style={styles.metricValue}>{stats.folding}</Text>
            <Text style={styles.metricLabel}>Folding Table</Text>
          </View>
        </View>

        {/* Active Washing Queue */}
        <Text style={styles.sectionTitle}>Processing Queue ({pendingProcessing.length})</Text>
        {pendingProcessing.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="water-outline" size={40} color="#CBD5E0" />
            <Text style={styles.emptyText}>No laundry bags currently in processing queue.</Text>
          </View>
        ) : (
          <View style={styles.listPanel}>
            {pendingProcessing.map((order) => (
              <View key={order.id} style={styles.staffQueueRow}>
                <View style={styles.orderMain}>
                  <Text style={styles.orderCode}>{order.qrCode} ({order.weight ? `${order.weight}kg` : "Unweighed"})</Text>
                  <Text style={styles.orderSub}>{order.serviceType} • Customer: {order.customerName}</Text>
                </View>
                <View style={[styles.statusBadge, getStatusColor(order.status)]}>
                  <Text style={[styles.statusBadgeText, getStatusTextColor(order.status)]}>{order.status}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

// 4. ADMIN DASHBOARD
function AdminDashboard({ orders, auditLogs, currentUser }: { orders: Order[]; auditLogs: AuditLog[]; currentUser: any }) {
  const stats = useMemo(() => {
    const totalOrders = orders.length;
    
    // Revenue calculations
    const revenue = orders
      .filter((o) => o.isPaid || o.status === "Delivered")
      .reduce((sum, o) => sum + o.estimatedCost, 0);

    // Satisfaction
    const ratings = orders.filter((o) => o.rating && o.rating > 0);
    const avgRating = ratings.length > 0
      ? (ratings.reduce((sum, o) => sum + (o.rating || 0), 0) / ratings.length).toFixed(1)
      : "5.0";

    // Most requested service
    const counts: Record<string, number> = {};
    orders.forEach((o) => {
      counts[o.serviceType] = (counts[o.serviceType] || 0) + 1;
    });
    
    let mostRequested = "Wash & Fold";
    let max = 0;
    Object.entries(counts).forEach(([k, v]) => {
      if (v > max) {
        max = v;
        mostRequested = k;
      }
    });

    return { totalOrders, revenue, avgRating, mostRequested };
  }, [orders]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.kicker}>Quick & Wash Console</Text>
            <Text style={styles.title}>Admin Panel</Text>
          </View>
          <View style={[styles.headerIcon, { backgroundColor: "#FFF5F5" }]}>
            <Ionicons name="shield-half" size={24} color="#E53E3E" />
          </View>
        </View>

        {/* Analytics Card Group */}
        <View style={styles.metricGrid}>
          <View style={styles.metricCard}>
            <Ionicons name="bar-chart" size={22} color="#0F52BA" />
            <Text style={styles.metricValue}>{formatCurrency(stats.revenue)}</Text>
            <Text style={styles.metricLabel}>Total Revenue</Text>
          </View>
          <View style={styles.metricCard}>
            <Ionicons name="document-text" size={22} color="#319795" />
            <Text style={styles.metricValue}>{stats.totalOrders}</Text>
            <Text style={styles.metricLabel}>All Bookings</Text>
          </View>
          <View style={styles.metricCard}>
            <Ionicons name="star" size={22} color="#D69E2E" />
            <Text style={styles.metricValue}>{stats.avgRating} / 5.0</Text>
            <Text style={styles.metricLabel}>Customer Rating</Text>
          </View>
          <View style={styles.metricCard}>
            <Ionicons name="ribbon" size={22} color="#805AD5" />
            <Text style={styles.metricValue} numberOfLines={1}>{stats.mostRequested}</Text>
            <Text style={styles.metricLabel}>Top Service</Text>
          </View>
        </View>

        {/* Dispatch Overview */}
        <Text style={styles.sectionTitle}>Recent Activity Logs</Text>
        <View style={styles.listPanel}>
          {auditLogs.slice(0, 5).map((log) => (
            <View key={log.id} style={styles.logRow}>
              <View style={styles.logTextWrapper}>
                <Text style={styles.logAction}>{log.action}</Text>
                <Text style={styles.logMeta}>User: {log.userName} • {new Date(log.timestamp).toLocaleTimeString()}</Text>
              </View>
              <Ionicons name="time-outline" size={16} color="#A0AEC0" />
            </View>
          ))}
          {auditLogs.length === 0 && (
            <Text style={styles.noLogsText}>No audit activity logs recorded yet.</Text>
          )}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

// STYLING STATUS BADGES
function getStatusColor(status: string) {
  switch (status) {
    case "Pending":
      return { backgroundColor: "#FFFDF0", borderColor: "#FEEBC8" };
    case "Pickup Scheduled":
      return { backgroundColor: "#EBF8FF", borderColor: "#BEE3F8" };
    case "Picked Up":
      return { backgroundColor: "#E2F9FF", borderColor: "#90CDF4" };
    case "Washing":
      return { backgroundColor: "#EBF4FF", borderColor: "#BEE3F8" };
    case "Drying":
      return { backgroundColor: "#FFFAF0", borderColor: "#FEEBC8" };
    case "Folding":
      return { backgroundColor: "#F9F5FF", borderColor: "#E9D8FD" };
    case "Ready for Delivery":
      return { backgroundColor: "#F3F0FF", borderColor: "#D6BCFA" };
    case "Delivered":
      return { backgroundColor: "#E6FFFA", borderColor: "#B2F5EA" };
    default:
      return { backgroundColor: "#F7FAFC", borderColor: "#E2E8F0" };
  }
}

function getStatusTextColor(status: string) {
  switch (status) {
    case "Pending":
      return { color: "#C05621" };
    case "Pickup Scheduled":
      return { color: "#2B6CB0" };
    case "Picked Up":
      return { color: "#2B6CB0" };
    case "Washing":
      return { color: "#2B6CB0" };
    case "Drying":
      return { color: "#DD6B20" };
    case "Folding":
      return { color: "#805AD5" };
    case "Ready for Delivery":
      return { color: "#553C9A" };
    case "Delivered":
      return { color: "#319795" };
    default:
      return { color: "#4A5568" };
  }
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
  content: {
    padding: 18,
    paddingBottom: 28,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  kicker: {
    color: "#667789",
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  title: {
    color: "#12202F",
    fontSize: 28,
    fontWeight: "800",
  },
  headerIcon: {
    alignItems: "center",
    backgroundColor: "#E0F3EE",
    borderRadius: 12,
    height: 48,
    justifyContent: "center",
    width: 48,
    elevation: 1,
  },
  loyaltyPanel: {
    backgroundColor: "#0F52BA",
    borderRadius: 16,
    padding: 18,
    marginBottom: 20,
    elevation: 3,
    shadowColor: "#0F52BA",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  loyaltyHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  loyaltyLabel: {
    color: "#E2E8F0",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  pointsValue: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "900",
    marginBottom: 8,
  },
  loyaltySub: {
    color: "#E2E8F0",
    fontSize: 12,
    lineHeight: 18,
  },
  sectionTitle: {
    color: "#12202F",
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 12,
    marginTop: 12,
  },
  listPanel: {
    backgroundColor: "#FFFFFF",
    borderColor: "#DEE7F0",
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
    marginBottom: 16,
    elevation: 1,
  },
  notificationRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderBottomColor: "#EDF2F7",
    borderBottomWidth: 1,
  },
  notificationText: {
    flex: 1,
    color: "#2D3748",
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 18,
  },
  emptyCard: {
    backgroundColor: "#FFFFFF",
    borderColor: "#DEE7F0",
    borderWidth: 1,
    borderRadius: 12,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyText: {
    color: "#718096",
    fontSize: 14,
    marginTop: 10,
    marginBottom: 16,
    textAlign: "center",
  },
  inlineButton: {
    backgroundColor: "#0F52BA",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    elevation: 1,
  },
  inlineButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },
  orderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomColor: "#EDF2F7",
    borderBottomWidth: 1,
  },
  orderMain: {
    flex: 1,
  },
  orderCode: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1A202C",
  },
  orderSub: {
    fontSize: 12,
    color: "#718096",
    marginTop: 4,
  },
  statusBadge: {
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  metricGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 16,
  },
  metricCard: {
    backgroundColor: "#FFFFFF",
    borderColor: "#DEE7F0",
    borderRadius: 12,
    borderWidth: 1,
    flexBasis: "48%",
    flexGrow: 1,
    padding: 16,
    elevation: 1,
  },
  metricValue: {
    color: "#12202F",
    fontSize: 20,
    fontWeight: "800",
    marginTop: 8,
  },
  metricLabel: {
    color: "#667789",
    fontSize: 12,
    marginTop: 4,
    fontWeight: "600",
  },
  taskRow: {
    padding: 16,
    borderBottomColor: "#EDF2F7",
    borderBottomWidth: 1,
  },
  taskInfo: {
    flex: 1,
  },
  taskHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  taskCustomer: {
    fontSize: 14,
    fontWeight: "700",
    color: "#2D3748",
  },
  taskAddress: {
    fontSize: 12,
    color: "#4A5568",
    marginTop: 6,
    lineHeight: 18,
  },
  staffQueueRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomColor: "#EDF2F7",
    borderBottomWidth: 1,
  },
  logRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderBottomColor: "#EDF2F7",
    borderBottomWidth: 1,
  },
  logTextWrapper: {
    flex: 1,
    marginRight: 8,
  },
  logAction: {
    fontSize: 13,
    fontWeight: "600",
    color: "#2D3748",
  },
  logMeta: {
    fontSize: 11,
    color: "#718096",
    marginTop: 4,
  },
  noLogsText: {
    padding: 18,
    textAlign: "center",
    color: "#A0AEC0",
    fontSize: 13,
  },
});
