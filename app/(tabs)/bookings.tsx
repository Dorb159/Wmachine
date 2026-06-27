import { Ionicons } from "@expo/vector-icons";
import { useState, useMemo } from "react";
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
  Platform,
} from "react-native";

import { useFinance, Order, formatCurrency, ServiceType, PaymentMethod } from "@/lib/lpdms-store";
import { LPDMS_SERVICES, AVAILABLE_SLOTS } from "@/lib/lpdms-api";

export default function BookingsScreen() {
  const { currentUser, orders, users, createOrder, updateOrderStatus, updateOrderWeight, assignRider, cancelOrder, recordSignature, uploadProof } = useFinance();
  const [modalVisible, setModalVisible] = useState(false);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [modalMode, setModalMode] = useState<"weight" | "rider" | "pickup" | "delivery">("weight");

  // Form states for Customer Booking
  const [serviceType, setServiceType] = useState<ServiceType>("Wash & Fold");
  const [pickupDate, setPickupDate] = useState("2026-06-27");
  const [pickupTime, setPickupTime] = useState(AVAILABLE_SLOTS[0]);
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Cash on Delivery");
  const [redeemPoints, setRedeemPoints] = useState(false);

  // States for Rider Modal
  const [riderWeight, setRiderWeight] = useState("");
  const [selectedRiderId, setSelectedRiderId] = useState("");

  // States for Signature / Proof Simulation
  const [signatureName, setSignatureName] = useState("");
  const [simulatedPhoto, setSimulatedPhoto] = useState(false);

  // Filter riders for Admin dispatch
  const riders = useMemo(() => {
    return users.filter((u) => u.role === "rider");
  }, [users]);

  if (!currentUser) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <Text style={styles.loadingText}>Session not found. Please log in.</Text>
      </SafeAreaView>
    );
  }

  // Handle Bookings submission
  async function handleBookOrder() {
    if (!pickupDate.trim()) {
      Alert.alert("Error", "Please enter a pickup date.");
      return;
    }
    
    // Estimate standard pricing based on service (minimum 5kg charge base)
    let rate = 35;
    if (serviceType === "Wash & Dry") rate = 50;
    else if (serviceType === "Dry Cleaning") rate = 150;
    else if (serviceType === "Ironing") rate = 30;

    const baseCost = rate * 5; 
    let pointsToRedeem = 0;
    
    if (redeemPoints) {
      // 1 point = 1 PHP off. Use up to available points, capped at cost
      pointsToRedeem = Math.min(currentUser?.loyaltyPoints || 0, baseCost);
    }

    try {
      await createOrder({
        serviceType,
        pickupDate,
        pickupTime,
        specialInstructions: specialInstructions.trim() || undefined,
        estimatedCost: baseCost,
        paymentMethod,
        pointsRedeemed: pointsToRedeem,
      });
      Alert.alert("Success", "Laundry pickup scheduled! A rider will be assigned shortly.");
      // Reset form
      setSpecialInstructions("");
      setRedeemPoints(false);
    } catch (e: any) {
      Alert.alert("Booking Failed", e.message || "Could not save order.");
    }
  }

  // Open modals helper
  function openOrderAction(order: Order, mode: "weight" | "rider" | "pickup" | "delivery") {
    setActiveOrder(order);
    setModalMode(mode);
    setModalVisible(true);
    setSimulatedPhoto(false);
    setSignatureName("");
    setRiderWeight(order.weight ? String(order.weight) : "");
    if (riders.length > 0) setSelectedRiderId(riders[0].id);
  }

  // Handle Modal Actions
  async function submitModalAction() {
    if (!activeOrder) return;
    
    try {
      if (modalMode === "weight") {
        const w = parseFloat(riderWeight);
        if (isNaN(w) || w <= 0) {
          Alert.alert("Invalid input", "Please input a valid weight greater than 0.");
          return;
        }
        await updateOrderWeight(activeOrder.id, w);
        await updateOrderStatus(activeOrder.id, "Washing"); // move from Picked Up to Washing
        Alert.alert("Success", `Weight of ${w}kg saved. Status changed to Washing.`);
      } 
      else if (modalMode === "rider") {
        const rider = riders.find((r) => r.id === selectedRiderId);
        if (!rider) {
          Alert.alert("Error", "No rider selected.");
          return;
        }
        await assignRider(activeOrder.id, rider.id, rider.name);
        Alert.alert("Success", `Assigned rider ${rider.name} to order.`);
      } 
      else if (modalMode === "pickup") {
        if (!simulatedPhoto) {
          Alert.alert("Proof required", "Please capture a simulated photo of the laundry bag.");
          return;
        }
        // Save dummy base64 string for photo
        await uploadProof(activeOrder.id, "pickup", "data:image/png;base64,dummy_pickup_proof");
        await updateOrderStatus(activeOrder.id, "Picked Up");
        Alert.alert("Success", "Pickup confirmed! Order is now in laundry queue.");
      } 
      else if (modalMode === "delivery") {
        if (!simulatedPhoto || !signatureName.trim()) {
          Alert.alert("Proof & Signature required", "Please upload photo proof and sign the customer name.");
          return;
        }
        await uploadProof(activeOrder.id, "delivery", "data:image/png;base64,dummy_delivery_proof");
        await recordSignature(activeOrder.id, `signed_by_${signatureName.trim()}`);
        await updateOrderStatus(activeOrder.id, "Delivered");
        Alert.alert("Success", "Delivery confirmed! Order completed.");
      }
      setModalVisible(false);
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to update order.");
    }
  }

  // ----------------------------------------------------
  // ROLE RENDER VIEWS
  // ----------------------------------------------------

  // 1. Customer View
  const renderCustomerBookings = () => {
    const customerOrders = orders.filter((o) => o.customerId === currentUser.id);
    
    return (
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Booking Form */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Book New Laundry Cycle</Text>
          
          {/* Service Selection */}
          <Text style={styles.label}>Select Service</Text>
          <View style={styles.serviceGrid}>
            {LPDMS_SERVICES.map((s) => (
              <Pressable
                key={s.id}
                onPress={() => setServiceType(s.name as ServiceType)}
                style={[styles.serviceCard, serviceType === s.name && styles.serviceCardActive]}
              >
                <Ionicons name={s.id === "wash-fold" ? "basket" : s.id === "wash-dry" ? "water" : s.id === "dry-clean" ? "sparkles" : "shirt"} size={22} color={serviceType === s.name ? "#FFFFFF" : "#0F52BA"} />
                <Text style={[styles.serviceName, serviceType === s.name && styles.serviceNameActive]}>{s.name}</Text>
                <Text style={[styles.servicePrice, serviceType === s.name && styles.servicePriceActive]}>₱{s.pricePerKg}/kg</Text>
              </Pressable>
            ))}
          </View>

          {/* Pickup Scheduling */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Pickup Date (YYYY-MM-DD)</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="calendar-outline" size={20} color="#718096" style={styles.inputIcon} />
              <TextInput
                placeholder="2026-06-27"
                style={styles.input}
                value={pickupDate}
                onChangeText={setPickupDate}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Pickup Time Slot</Text>
            <View style={styles.slotsGrid}>
              {AVAILABLE_SLOTS.map((slot) => (
                <Pressable
                  key={slot}
                  onPress={() => setPickupTime(slot)}
                  style={[styles.slotChip, pickupTime === slot && styles.slotChipActive]}
                >
                  <Text style={[styles.slotText, pickupTime === slot && styles.slotTextActive]}>{slot}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Special Instructions (Optional)</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                placeholder="e.g. Separate white clothes, delicates, hang dry only"
                placeholderTextColor="#A0AEC0"
                style={styles.input}
                value={specialInstructions}
                onChangeText={setSpecialInstructions}
              />
            </View>
          </View>

          {/* Payment Method */}
          <Text style={styles.label}>Payment Method</Text>
          <View style={styles.paymentRow}>
            {(["Cash on Delivery", "GCash", "Maya"] as PaymentMethod[]).map((pm) => (
              <Pressable
                key={pm}
                onPress={() => setPaymentMethod(pm)}
                style={[styles.paymentChip, paymentMethod === pm && styles.paymentChipActive]}
              >
                <Text style={[styles.paymentText, paymentMethod === pm && styles.paymentTextActive]}>{pm}</Text>
              </Pressable>
            ))}
          </View>

          {/* Loyalty Points Redeem */}
          {currentUser.loyaltyPoints > 0 && (
            <Pressable
              onPress={() => setRedeemPoints(!redeemPoints)}
              style={styles.loyaltyRedeemRow}
            >
              <Ionicons
                name={redeemPoints ? "checkbox" : "square-outline"}
                size={22}
                color="#0F52BA"
              />
              <Text style={styles.loyaltyRedeemText}>
                Redeem points (Available: {currentUser.loyaltyPoints} pts = ₱{currentUser.loyaltyPoints} discount)
              </Text>
            </Pressable>
          )}

          {/* Estimated Pricing Banner */}
          <View style={styles.estimateBanner}>
            <Text style={styles.estimateLabel}>Estimated Price (Min. 5kg base charge):</Text>
            <Text style={styles.estimateCost}>
              {redeemPoints 
                ? formatCurrency(Math.max(0, (serviceType === "Wash & Fold" ? 35 : serviceType === "Wash & Dry" ? 50 : serviceType === "Dry Cleaning" ? 150 : 30) * 5 - currentUser.loyaltyPoints))
                : formatCurrency((serviceType === "Wash & Fold" ? 35 : serviceType === "Wash & Dry" ? 50 : serviceType === "Dry Cleaning" ? 150 : 30) * 5)
              }
            </Text>
            <Text style={styles.estimateNote}>* Final pricing calculated upon laundry weighing at the station.</Text>
          </View>

          <Pressable style={styles.primaryButton} onPress={handleBookOrder}>
            <Text style={styles.primaryButtonText}>Confirm Pickup Booking</Text>
            <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
          </Pressable>
        </View>

        {/* Past Bookings */}
        <Text style={styles.sectionTitle}>Your Booking History</Text>
        <View style={styles.listPanel}>
          {customerOrders.map((order) => (
            <View key={order.id} style={styles.orderItem}>
              <View style={styles.orderLeft}>
                <Text style={styles.orderQr}>{order.qrCode}</Text>
                <Text style={styles.orderDetail}>{order.serviceType} • {order.pickupDate}</Text>
                {order.isPaid && <Text style={styles.paidBadge}>Paid</Text>}
              </View>
              <View style={styles.orderRight}>
                <Text style={styles.orderCost}>{formatCurrency(order.estimatedCost)}</Text>
                <Text style={styles.orderStatusText}>{order.status}</Text>
              </View>
            </View>
          ))}
          {customerOrders.length === 0 && (
            <Text style={styles.emptyListText}>No booking history found.</Text>
          )}
        </View>
      </ScrollView>
    );
  };

  // 2. Rider View
  const renderRiderBookings = () => {
    // List orders assigned to this rider or pending assignment
    const assignedTasks = orders.filter((o) => o.riderId === currentUser.id && o.status !== "Delivered");
    const openPool = orders.filter((o) => o.status === "Pending" && !o.riderId);

    return (
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Open Job Pool */}
        <Text style={styles.sectionTitle}>Available Job Board</Text>
        <View style={styles.listPanel}>
          {openPool.map((order) => (
            <View key={order.id} style={styles.riderJobRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.orderQr}>{order.qrCode} ({order.serviceType})</Text>
                <Text style={styles.taskAddress}>📍 Address: {order.specialInstructions ? `[Instructions: ${order.specialInstructions}]` : "Standard pickup"}</Text>
                <Text style={styles.taskAddress}>Pickup Date: {order.pickupDate} ({order.pickupTime})</Text>
              </View>
              <Pressable
                onPress={() => assignRider(order.id, currentUser.id, currentUser.name)}
                style={styles.actionBadge}
              >
                <Text style={styles.actionBadgeText}>Accept job</Text>
              </Pressable>
            </View>
          ))}
          {openPool.length === 0 && (
            <Text style={styles.emptyListText}>No unassigned pickups currently.</Text>
          )}
        </View>

        {/* Active Route Deliveries & Pickups */}
        <Text style={styles.sectionTitle}>My Active Tasks ({assignedTasks.length})</Text>
        <View style={styles.listPanel}>
          {assignedTasks.map((order) => (
            <View key={order.id} style={styles.riderTaskItem}>
              <View style={{ flex: 1 }}>
                <View style={styles.taskHeaderRow}>
                  <Text style={styles.orderQr}>{order.qrCode}</Text>
                  <Text style={styles.orderStatusText}>{order.status}</Text>
                </View>
                <Text style={styles.taskCustomer}>Customer: {order.customerName}</Text>
                <Text style={styles.taskAddress}>Address: {order.specialInstructions || "Standard address"}</Text>
              </View>

              {/* Action trigger based on order status */}
              {order.status === "Pickup Scheduled" && (
                <Pressable
                  onPress={() => openOrderAction(order, "pickup")}
                  style={[styles.taskActionBtn, { backgroundColor: "#DD6B20" }]}
                >
                  <Ionicons name="camera" size={16} color="#FFFFFF" />
                  <Text style={styles.taskActionText}>Confirm Pickup</Text>
                </Pressable>
              )}
              {order.status === "Ready for Delivery" && (
                <Pressable
                  onPress={() => openOrderAction(order, "delivery")}
                  style={[styles.taskActionBtn, { backgroundColor: "#319795" }]}
                >
                  <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
                  <Text style={styles.taskActionText}>Complete Delivery</Text>
                </Pressable>
              )}
              {order.status === "Picked Up" || order.status === "Washing" || order.status === "Drying" || order.status === "Folding" ? (
                <Text style={styles.taskWaitNote}>Processing at Laundry Station...</Text>
              ) : null}
            </View>
          ))}
          {assignedTasks.length === 0 && (
            <Text style={styles.emptyListText}>No tasks currently assigned to you.</Text>
          )}
        </View>
      </ScrollView>
    );
  };

  // 3. Laundry Staff View
  const renderStaffBookings = () => {
    // List orders that need weighting or status progression
    const toWeigh = orders.filter((o) => o.status === "Picked Up");
    const processing = orders.filter((o) => o.status === "Washing" || o.status === "Drying" || o.status === "Folding");

    return (
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Weighing Queue */}
        <Text style={styles.sectionTitle}>Incoming Baggage (Needs weighing)</Text>
        <View style={styles.listPanel}>
          {toWeigh.map((order) => (
            <View key={order.id} style={styles.staffTaskRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.orderQr}>{order.qrCode} ({order.customerName})</Text>
                <Text style={styles.taskAddress}>Service: {order.serviceType} • Instructions: {order.specialInstructions || "None"}</Text>
              </View>
              <Pressable
                onPress={() => openOrderAction(order, "weight")}
                style={styles.actionBadge}
              >
                <Text style={styles.actionBadgeText}>Weigh & Process</Text>
              </Pressable>
            </View>
          ))}
          {toWeigh.length === 0 && (
            <Text style={styles.emptyListText}>No new incoming laundry bags to weigh.</Text>
          )}
        </View>

        {/* Status Transition Board */}
        <Text style={styles.sectionTitle}>Washing / Drying / Folding Boards</Text>
        <View style={styles.listPanel}>
          {processing.map((order) => (
            <View key={order.id} style={styles.staffQueueProgressRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.orderQr}>{order.qrCode} • Status: {order.status}</Text>
                <Text style={styles.taskAddress}>Service: {order.serviceType} • Weight: {order.weight} kg</Text>
              </View>
              {order.status === "Washing" && (
                <Pressable
                  onPress={() => updateOrderStatus(order.id, "Drying")}
                  style={[styles.actionBadge, { backgroundColor: "#DD6B20" }]}
                >
                  <Text style={styles.actionBadgeText}>Set Drying</Text>
                </Pressable>
              )}
              {order.status === "Drying" && (
                <Pressable
                  onPress={() => updateOrderStatus(order.id, "Folding")}
                  style={[styles.actionBadge, { backgroundColor: "#805AD5" }]}
                >
                  <Text style={styles.actionBadgeText}>Set Folding</Text>
                </Pressable>
              )}
              {order.status === "Folding" && (
                <Pressable
                  onPress={() => updateOrderStatus(order.id, "Ready for Delivery")}
                  style={[styles.actionBadge, { backgroundColor: "#319795" }]}
                >
                  <Text style={styles.actionBadgeText}>Set Ready</Text>
                </Pressable>
              )}
            </View>
          ))}
          {processing.length === 0 && (
            <Text style={styles.emptyListText}>No laundry in wash processing boards.</Text>
          )}
        </View>
      </ScrollView>
    );
  };

  // 4. Admin View
  const renderAdminBookings = () => {
    // List all bookings for dispatch and deletion
    return (
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Text style={styles.sectionTitle}>System Order Manager</Text>
        <View style={styles.listPanel}>
          {orders.map((order) => (
            <View key={order.id} style={styles.adminOrderRow}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <View style={styles.taskHeaderRow}>
                  <Text style={styles.orderQr}>{order.qrCode}</Text>
                  <Text style={styles.orderStatusText}>{order.status}</Text>
                </View>
                <Text style={styles.taskCustomer}>Cust: {order.customerName} • {order.serviceType}</Text>
                <Text style={styles.taskAddress}>Rider: {order.riderName || "Unassigned"}</Text>
              </View>
              <View style={{ gap: 6 }}>
                {!order.riderId && order.status === "Pending" && (
                  <Pressable
                    onPress={() => openOrderAction(order, "rider")}
                    style={styles.actionBadge}
                  >
                    <Text style={styles.actionBadgeText}>Assign Rider</Text>
                  </Pressable>
                )}
                {order.status !== "Delivered" && (
                  <Pressable
                    onPress={() => cancelOrder(order.id)}
                    style={[styles.actionBadge, { backgroundColor: "#E53E3E" }]}
                  >
                    <Text style={styles.actionBadgeText}>Cancel</Text>
                  </Pressable>
                )}
              </View>
            </View>
          ))}
          {orders.length === 0 && (
            <Text style={styles.emptyListText}>No orders currently in the system.</Text>
          )}
        </View>
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Quick & Wash Console</Text>
        <Text style={styles.roleSub}>Role: {currentUser.role.toUpperCase()}</Text>
      </View>

      {/* Render role specific actions */}
      {currentUser.role === "customer" && renderCustomerBookings()}
      {currentUser.role === "rider" && renderRiderBookings()}
      {currentUser.role === "staff" && renderStaffBookings()}
      {currentUser.role === "admin" && renderAdminBookings()}

      {/* -------------------------------------------------
          ACTION MODALS
          ------------------------------------------------- */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {modalMode === "weight" && `Weigh Laundry ${activeOrder?.qrCode}`}
              {modalMode === "rider" && `Assign Rider to ${activeOrder?.qrCode}`}
              {modalMode === "pickup" && `Confirm Laundry Pickup: ${activeOrder?.qrCode}`}
              {modalMode === "delivery" && `Confirm Delivery: ${activeOrder?.qrCode}`}
            </Text>

            {/* WEIGHT ENTRY FOR STAFF */}
            {modalMode === "weight" && (
              <View style={styles.modalBody}>
                <Text style={styles.modalLabel}>Enter Actual Weight (kg):</Text>
                <TextInput
                  placeholder="e.g. 6.8"
                  keyboardType="numeric"
                  style={styles.modalInput}
                  value={riderWeight}
                  onChangeText={setRiderWeight}
                />
                <Text style={styles.modalNote}>* Weight calculation automatically adjusts pricing. Base: ₱35/kg Wash & Fold, ₱50/kg Wash & Dry.</Text>
              </View>
            )}

            {/* RIDER ASSIGNMENT FOR ADMIN */}
            {modalMode === "rider" && (
              <View style={styles.modalBody}>
                <Text style={styles.modalLabel}>Select Rider:</Text>
                {riders.length === 0 ? (
                  <Text style={styles.errorText}>No riders registered in the local system.</Text>
                ) : (
                  <View style={styles.riderSelectorList}>
                    {riders.map((r) => (
                      <Pressable
                        key={r.id}
                        onPress={() => setSelectedRiderId(r.id)}
                        style={[styles.riderSelectBtn, selectedRiderId === r.id && styles.riderSelectBtnActive]}
                      >
                        <Text style={[styles.riderSelectText, selectedRiderId === r.id && styles.riderSelectTextActive]}>
                          🚴 {r.name} ({r.phone})
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* RIDER PICKUP PHOTO PROOF */}
            {modalMode === "pickup" && (
              <View style={styles.modalBody}>
                <Text style={styles.modalLabel}>Scan bag QR or upload proof:</Text>
                <Pressable
                  onPress={() => setSimulatedPhoto(true)}
                  style={[styles.photoUploadBtn, simulatedPhoto && styles.photoUploadBtnSuccess]}
                >
                  <Ionicons name={simulatedPhoto ? "checkmark-circle" : "camera"} size={26} color={simulatedPhoto ? "#FFFFFF" : "#0F52BA"} />
                  <Text style={[styles.photoUploadText, simulatedPhoto && styles.photoUploadTextActive]}>
                    {simulatedPhoto ? "Simulated Camera Shot: laundry_bag.png" : "Simulate Camera Shot"}
                  </Text>
                </Pressable>
              </View>
            )}

            {/* RIDER DELIVERY PROOF & CUSTOMER SIGNATURE */}
            {modalMode === "delivery" && (
              <View style={styles.modalBody}>
                <Text style={styles.modalLabel}>Delivery Photo Proof:</Text>
                <Pressable
                  onPress={() => setSimulatedPhoto(true)}
                  style={[styles.photoUploadBtn, simulatedPhoto && styles.photoUploadBtnSuccess, { marginBottom: 16 }]}
                >
                  <Ionicons name={simulatedPhoto ? "checkmark-circle" : "camera"} size={26} color={simulatedPhoto ? "#FFFFFF" : "#0F52BA"} />
                  <Text style={[styles.photoUploadText, simulatedPhoto && styles.photoUploadTextActive]}>
                    {simulatedPhoto ? "Simulated Delivery Proof Uploaded" : "Take Delivery Photo"}
                  </Text>
                </Pressable>

                <Text style={styles.modalLabel}>Customer Signature Name:</Text>
                <TextInput
                  placeholder="Type customer's name to sign"
                  style={styles.modalInput}
                  value={signatureName}
                  onChangeText={setSignatureName}
                />
                
                {/* Visual signature simulation */}
                <View style={styles.signaturePad}>
                  {signatureName.trim() ? (
                    <Text style={styles.scriptSignature}>{signatureName}</Text>
                  ) : (
                    <Text style={styles.signaturePlaceholder}>Signature Canvas (Interactive Simulation)</Text>
                  )}
                </View>
              </View>
            )}

            <View style={styles.modalFooter}>
              <Pressable
                onPress={() => setModalVisible(false)}
                style={[styles.modalBtn, styles.modalBtnCancel]}
              >
                <Text style={styles.modalBtnCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={submitModalAction}
                style={[styles.modalBtn, styles.modalBtnSubmit]}
              >
                <Text style={styles.modalBtnSubmitText}>Confirm</Text>
              </Pressable>
            </View>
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
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    elevation: 1,
    borderColor: "#E2E8F0",
    borderWidth: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1A202C",
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: "#4A5568",
    marginBottom: 6,
  },
  serviceGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  serviceCard: {
    flexBasis: "48%",
    flexGrow: 1,
    padding: 12,
    borderColor: "#E2E8F0",
    borderWidth: 1,
    borderRadius: 10,
    alignItems: "center",
  },
  serviceCardActive: {
    backgroundColor: "#0F52BA",
    borderColor: "#0F52BA",
  },
  serviceName: {
    fontSize: 12,
    fontWeight: "700",
    color: "#4A5568",
    marginTop: 6,
  },
  serviceNameActive: {
    color: "#FFFFFF",
  },
  servicePrice: {
    fontSize: 11,
    color: "#718096",
    marginTop: 2,
  },
  servicePriceActive: {
    color: "#E2E8F0",
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderColor: "#E2E8F0",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: "#F7FAFC",
    height: 44,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: "100%",
    fontSize: 14,
    color: "#2D3748",
  },
  slotsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  slotChip: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 6,
    borderColor: "#E2E8F0",
    borderWidth: 1,
    backgroundColor: "#FFFFFF",
  },
  slotChipActive: {
    backgroundColor: "#0F52BA",
    borderColor: "#0F52BA",
  },
  slotText: {
    fontSize: 11,
    color: "#4A5568",
    fontWeight: "600",
  },
  slotTextActive: {
    color: "#FFFFFF",
  },
  paymentRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 14,
  },
  paymentChip: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: 6,
    borderColor: "#E2E8F0",
    borderWidth: 1,
  },
  paymentChipActive: {
    backgroundColor: "#0F52BA",
    borderColor: "#0F52BA",
  },
  paymentText: {
    fontSize: 11,
    color: "#4A5568",
    fontWeight: "600",
  },
  paymentTextActive: {
    color: "#FFFFFF",
  },
  loyaltyRedeemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginVertical: 10,
  },
  loyaltyRedeemText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#4A5568",
    flex: 1,
  },
  estimateBanner: {
    backgroundColor: "#F7FAFC",
    padding: 12,
    borderRadius: 8,
    borderColor: "#E2E8F0",
    borderWidth: 1,
    marginBottom: 14,
  },
  estimateLabel: {
    fontSize: 11,
    color: "#718096",
  },
  estimateCost: {
    fontSize: 22,
    fontWeight: "900",
    color: "#0F52BA",
    marginTop: 4,
  },
  estimateNote: {
    fontSize: 9,
    color: "#A0AEC0",
    marginTop: 4,
  },
  primaryButton: {
    backgroundColor: "#0F52BA",
    borderRadius: 8,
    height: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    elevation: 1,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1D2B3E",
    marginBottom: 10,
    marginTop: 8,
  },
  listPanel: {
    backgroundColor: "#FFFFFF",
    borderColor: "#E2E8F0",
    borderWidth: 1,
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 20,
  },
  orderItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
    borderBottomColor: "#EDF2F7",
    borderBottomWidth: 1,
  },
  orderLeft: {
    flex: 1,
  },
  orderQr: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1A202C",
  },
  orderDetail: {
    fontSize: 11,
    color: "#718096",
    marginTop: 2,
  },
  paidBadge: {
    fontSize: 9,
    fontWeight: "700",
    color: "#319795",
    backgroundColor: "#E6FFFA",
    width: 32,
    textAlign: "center",
    paddingVertical: 1,
    borderRadius: 4,
    marginTop: 4,
  },
  orderRight: {
    alignItems: "flex-end",
  },
  orderCost: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F52BA",
  },
  orderStatusText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#718096",
    marginTop: 2,
  },
  emptyListText: {
    padding: 20,
    textAlign: "center",
    color: "#A0AEC0",
    fontSize: 13,
  },
  riderJobRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderBottomColor: "#EDF2F7",
    borderBottomWidth: 1,
  },
  taskAddress: {
    fontSize: 11,
    color: "#4A5568",
    marginTop: 2,
  },
  actionBadge: {
    backgroundColor: "#0F52BA",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  actionBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  riderTaskItem: {
    padding: 14,
    borderBottomColor: "#EDF2F7",
    borderBottomWidth: 1,
    gap: 8,
  },
  taskHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  taskCustomer: {
    fontSize: 12,
    fontWeight: "700",
    color: "#2D3748",
  },
  taskActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 36,
    borderRadius: 6,
    gap: 6,
    marginTop: 6,
  },
  taskActionText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  taskWaitNote: {
    fontSize: 10,
    color: "#A0AEC0",
    fontStyle: "italic",
    textAlign: "center",
    marginTop: 4,
  },
  staffTaskRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderBottomColor: "#EDF2F7",
    borderBottomWidth: 1,
  },
  staffQueueProgressRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderBottomColor: "#EDF2F7",
    borderBottomWidth: 1,
  },
  adminOrderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderBottomColor: "#EDF2F7",
    borderBottomWidth: 1,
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
  modalTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1D2B3E",
    marginBottom: 16,
  },
  modalBody: {
    marginBottom: 20,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#4A5568",
    marginBottom: 8,
  },
  modalInput: {
    borderColor: "#E2E8F0",
    borderWidth: 1,
    borderRadius: 8,
    height: 44,
    paddingHorizontal: 12,
    fontSize: 14,
    color: "#2D3748",
    backgroundColor: "#F7FAFC",
  },
  modalNote: {
    fontSize: 9,
    color: "#718096",
    marginTop: 8,
    lineHeight: 12,
  },
  errorText: {
    fontSize: 12,
    color: "#E53E3E",
    fontWeight: "600",
  },
  riderSelectorList: {
    gap: 8,
  },
  riderSelectBtn: {
    padding: 12,
    borderColor: "#E2E8F0",
    borderWidth: 1,
    borderRadius: 8,
  },
  riderSelectBtnActive: {
    backgroundColor: "#EBF8FF",
    borderColor: "#3182CE",
  },
  riderSelectText: {
    fontSize: 13,
    color: "#4A5568",
    fontWeight: "600",
  },
  riderSelectTextActive: {
    color: "#2B6CB0",
  },
  photoUploadBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 70,
    borderColor: "#0F52BA",
    borderStyle: "dashed",
    borderWidth: 2,
    borderRadius: 10,
    gap: 10,
    backgroundColor: "#F0F4F8",
  },
  photoUploadBtnSuccess: {
    backgroundColor: "#E6FFFA",
    borderColor: "#319795",
  },
  photoUploadText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F52BA",
  },
  photoUploadTextActive: {
    color: "#319795",
  },
  signaturePad: {
    height: 100,
    borderColor: "#CBD5E0",
    borderWidth: 1,
    borderRadius: 8,
    marginTop: 12,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
  },
  signaturePlaceholder: {
    color: "#A0AEC0",
    fontSize: 12,
  },
  scriptSignature: {
    fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
    fontSize: 28,
    fontStyle: "italic",
    color: "#1A202C",
    letterSpacing: 2,
  },
  modalFooter: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
  },
  modalBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  modalBtnCancel: {
    backgroundColor: "#EDF2F7",
  },
  modalBtnCancelText: {
    color: "#4A5568",
    fontWeight: "700",
    fontSize: 13,
  },
  modalBtnSubmit: {
    backgroundColor: "#0F52BA",
  },
  modalBtnSubmitText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },
});
