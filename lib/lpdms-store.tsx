import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";
import { isSupabaseConfigured, supabase as originalSupabase } from "./supabase";

const supabase = originalSupabase as any;

export type UserRole = "customer" | "rider" | "staff" | "admin";

export type UserProfile = {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: UserRole;
  loyaltyPoints: number;
};

export type ServiceType = "Wash & Fold" | "Wash & Dry" | "Dry Cleaning" | "Ironing";

export type OrderStatus =
  | "Pending"
  | "Pickup Scheduled"
  | "Picked Up"
  | "Washing"
  | "Drying"
  | "Folding"
  | "Ready for Delivery"
  | "Delivered";

export type PaymentMethod = "Cash on Delivery" | "GCash" | "Maya" | "Credit/Debit Card";

export type Order = {
  id: string;
  customerId: string;
  customerName: string;
  serviceType: ServiceType;
  status: OrderStatus;
  pickupDate: string;
  pickupTime: string;
  specialInstructions?: string;
  estimatedCost: number;
  weight?: number;
  riderId?: string;
  riderName?: string;
  paymentMethod: PaymentMethod;
  isPaid: boolean;
  rating?: number;
  review?: string;
  complaints?: string;
  pickupProof?: string;
  deliveryProof?: string;
  customerSignature?: string;
  qrCode: string;
  createdAt: string;
  updatedAt: string;
};

export type InventoryItem = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  updatedAt: string;
};

export type AuditLog = {
  id: string;
  userId?: string;
  userName: string;
  action: string;
  timestamp: string;
};

type LaundryContextValue = {
  currentUser: UserProfile | null;
  orders: Order[];
  inventory: InventoryItem[];
  auditLogs: AuditLog[];
  users: UserProfile[]; // list of all registered users for admin / dispatch lookup
  databaseStatus: "local" | "syncing" | "connected" | "error";
  databaseMessage: string;
  
  registerUser: (profile: Omit<UserProfile, "id" | "loyaltyPoints">, password?: string) => Promise<UserProfile>;
  loginUser: (email: string, password?: string) => Promise<UserProfile>;
  logout: () => Promise<void>;
  
  createOrder: (orderData: {
    serviceType: ServiceType;
    pickupDate: string;
    pickupTime: string;
    specialInstructions?: string;
    estimatedCost: number;
    paymentMethod: PaymentMethod;
    pointsRedeemed?: number;
  }) => Promise<void>;
  
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  updateOrderWeight: (orderId: string, weight: number) => Promise<void>;
  assignRider: (orderId: string, riderId: string, riderName: string) => Promise<void>;
  cancelOrder: (orderId: string) => Promise<void>;
  submitFeedback: (orderId: string, rating: number, review: string, complaints?: string) => Promise<void>;
  uploadProof: (orderId: string, type: "pickup" | "delivery", proofBase64: string) => Promise<void>;
  recordSignature: (orderId: string, signatureBase64: string) => Promise<void>;
  
  updateInventoryQty: (itemId: string, quantity: number) => Promise<void>;
  addAuditLog: (action: string) => Promise<void>;
  
  // Quick Switcher for local testing
  setTempRole: (role: UserRole) => void;
};

const LaundryContext = createContext<LaundryContextValue | undefined>(undefined);

const DEFAULT_INVENTORY: InventoryItem[] = [
  { id: "detergent", name: "Liquid Detergent", quantity: 50.0, unit: "Liters", updatedAt: new Date().toISOString() },
  { id: "softener", name: "Fabric Softener", quantity: 30.0, unit: "Liters", updatedAt: new Date().toISOString() },
  { id: "bags", name: "Laundry Bags", quantity: 150, unit: "Pcs", updatedAt: new Date().toISOString() },
  { id: "hangers", name: "Plastic Hangers", quantity: 200, unit: "Pcs", updatedAt: new Date().toISOString() },
];

export function FinanceProvider({ children }: PropsWithChildren) {
  // Keeping export name as FinanceProvider for RootLayout compatibility, but inner structure is Laundry system
  return <LaundryProvider>{children}</LaundryProvider>;
}

export function LaundryProvider({ children }: PropsWithChildren) {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>(DEFAULT_INVENTORY);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  
  const [databaseStatus, setDatabaseStatus] = useState<LaundryContextValue["databaseStatus"]>(
    isSupabaseConfigured ? "syncing" : "local"
  );
  const [databaseMessage, setDatabaseMessage] = useState(
    isSupabaseConfigured
      ? "Checking Supabase session..."
      : "Running in persistent local mode. All data is saved in AsyncStorage."
  );

  // 1. Initial Load of Local Storage data
  useEffect(() => {
    async function loadLocalData() {
      try {
        const storedUsers = await AsyncStorage.getItem("qw_users");
        const storedOrders = await AsyncStorage.getItem("qw_orders");
        const storedInventory = await AsyncStorage.getItem("qw_inventory");
        const storedLogs = await AsyncStorage.getItem("qw_logs");
        const sessionUser = await AsyncStorage.getItem("qw_current_user");

        if (storedUsers) setUsers(JSON.parse(storedUsers));
        if (storedOrders) setOrders(JSON.parse(storedOrders));
        if (storedInventory) setInventory(JSON.parse(storedInventory));
        if (storedLogs) setAuditLogs(JSON.parse(storedLogs));
        if (sessionUser) {
          const parsedUser = JSON.parse(sessionUser);
          setCurrentUser(parsedUser);
          setUserId(parsedUser.id);
        }
      } catch (e) {
        console.error("Failed to load local data", e);
      }
    }
    loadLocalData();
  }, []);

  // 2. Supabase auth synchronization
  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }: any) => {
      const authUser = data.session?.user;
      if (authUser) {
        setUserId(authUser.id);
        syncUserProfile(authUser.id, authUser.email || "");
      } else {
        setDatabaseStatus("local");
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event: any, session: any) => {
      const authUser = session?.user;
      if (authUser) {
        setUserId(authUser.id);
        syncUserProfile(authUser.id, authUser.email || "");
      } else {
        setUserId(null);
        setCurrentUser(null);
        await AsyncStorage.removeItem("qw_current_user");
        setDatabaseStatus("local");
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  // 3. Supabase profiles sync
  async function syncUserProfile(uid: string, email: string) {
    if (!supabase) return;
    setDatabaseStatus("syncing");
    try {
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", uid)
        .single();

      if (error && error.code !== "PGRST116") {
        throw error;
      }

      if (profile) {
        const uProfile: UserProfile = {
          id: profile.id,
          name: profile.full_name,
          email: profile.email,
          phone: profile.phone,
          address: profile.address,
          role: profile.role as UserRole,
          loyaltyPoints: profile.loyalty_points,
        };
        setCurrentUser(uProfile);
        await AsyncStorage.setItem("qw_current_user", JSON.stringify(uProfile));
        setDatabaseStatus("connected");
        setDatabaseMessage("Connected to Supabase.");
        
        // Also fetch orders, inventory, and logs from Supabase
        fetchSupabaseData();
      } else {
        // Profile doesn't exist yet, wait for registration trigger
        setDatabaseStatus("connected");
      }
    } catch (e: any) {
      setDatabaseStatus("error");
      setDatabaseMessage(e.message || "Failed to sync profile");
    }
  }

  async function fetchSupabaseData() {
    if (!supabase) return;
    try {
      const { data: ords } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
      const { data: inv } = await supabase.from("inventory").select("*");
      const { data: logs } = await supabase.from("audit_logs").select("*").order("timestamp", { ascending: false });
      const { data: profs } = await supabase.from("profiles").select("*");

      if (ords) {
        const mappedOrders: Order[] = ords.map((o: any) => ({
          id: o.id,
          customerId: o.customer_id,
          customerName: o.customer_name,
          serviceType: o.service_type as ServiceType,
          status: o.status as OrderStatus,
          pickupDate: o.pickup_date,
          pickupTime: o.pickup_time,
          specialInstructions: o.special_instructions || undefined,
          estimatedCost: Number(o.estimated_cost),
          weight: o.weight ? Number(o.weight) : undefined,
          riderId: o.rider_id || undefined,
          riderName: o.rider_name || undefined,
          paymentMethod: o.payment_method as PaymentMethod,
          isPaid: o.is_paid,
          rating: o.rating || undefined,
          review: o.review || undefined,
          complaints: o.complaints || undefined,
          pickupProof: o.pickup_proof || undefined,
          deliveryProof: o.delivery_proof || undefined,
          customerSignature: o.customer_signature || undefined,
          qrCode: o.qr_code,
          createdAt: o.created_at,
          updatedAt: o.updated_at,
        }));
        setOrders(mappedOrders);
        await AsyncStorage.setItem("qw_orders", JSON.stringify(mappedOrders));
      }

      if (inv && inv.length > 0) {
        const mappedInv: InventoryItem[] = inv.map((i: any) => ({
          id: i.id,
          name: i.name,
          quantity: Number(i.quantity),
          unit: i.unit,
          updatedAt: i.updated_at,
        }));
        setInventory(mappedInv);
        await AsyncStorage.setItem("qw_inventory", JSON.stringify(mappedInv));
      }

      if (logs) {
        const mappedLogs: AuditLog[] = logs.map((l: any) => ({
          id: l.id,
          userId: l.user_id || undefined,
          userName: l.user_name,
          action: l.action,
          timestamp: l.timestamp,
        }));
        setAuditLogs(mappedLogs);
        await AsyncStorage.setItem("qw_logs", JSON.stringify(mappedLogs));
      }

      if (profs) {
        const mappedUsers: UserProfile[] = profs.map((p: any) => ({
          id: p.id,
          name: p.full_name,
          email: p.email,
          phone: p.phone,
          address: p.address,
          role: p.role as UserRole,
          loyaltyPoints: p.loyalty_points,
        }));
        setUsers(mappedUsers);
        await AsyncStorage.setItem("qw_users", JSON.stringify(mappedUsers));
      }
    } catch (e) {
      console.error("Failed to fetch Supabase records", e);
    }
  }

  // 4. Save functions helper
  async function persistLocalUsers(newUsersList: UserProfile[]) {
    setUsers(newUsersList);
    await AsyncStorage.setItem("qw_users", JSON.stringify(newUsersList));
  }

  async function persistLocalOrders(newOrdersList: Order[]) {
    setOrders(newOrdersList);
    await AsyncStorage.setItem("qw_orders", JSON.stringify(newOrdersList));
  }

  async function persistLocalInventory(newInventoryList: InventoryItem[]) {
    setInventory(newInventoryList);
    await AsyncStorage.setItem("qw_inventory", JSON.stringify(newInventoryList));
  }

  async function persistLocalLogs(newLogsList: AuditLog[]) {
    setAuditLogs(newLogsList);
    await AsyncStorage.setItem("qw_logs", JSON.stringify(newLogsList));
  }

  // 5. Auth API
  async function registerUser(profileData: Omit<UserProfile, "id" | "loyaltyPoints">, password?: string) {
    if (supabase) {
      // Supabase Signup
      const { data, error } = await supabase.auth.signUp({
        email: profileData.email,
        password: password || "qw123456",
        options: {
          data: {
            full_name: profileData.name,
          },
        },
      });

      if (error) throw error;
      if (!data.user) throw new Error("Registration failed");

      const uid = data.user.id;
      const newProfile = {
        id: uid,
        full_name: profileData.name,
        email: profileData.email,
        phone: profileData.phone,
        address: profileData.address,
        role: profileData.role,
        loyalty_points: 0,
      };

      const { error: profileError } = await supabase.from("profiles").upsert(newProfile);
      if (profileError) throw profileError;

      const userProfile: UserProfile = {
        id: uid,
        name: profileData.name,
        email: profileData.email,
        phone: profileData.phone,
        address: profileData.address,
        role: profileData.role,
        loyaltyPoints: 0,
      };

      setCurrentUser(userProfile);
      setUserId(uid);
      await AsyncStorage.setItem("qw_current_user", JSON.stringify(userProfile));

      // Append to local users too
      const updatedList = [...users.filter((u: UserProfile) => u.id !== uid), userProfile];
      await persistLocalUsers(updatedList);

      await addAuditLogInternal("User registration (Supabase)", userProfile);
      return userProfile;
    } else {
      // Offline Local Signup
      const uid = "user_" + Math.random().toString(36).substring(2, 11);
      const emailExists = users.some((u: UserProfile) => u.email.toLowerCase() === profileData.email.toLowerCase());
      if (emailExists) throw new Error("Email already registered!");

      // Store local password mapping in AsyncStorage
      await AsyncStorage.setItem(`qw_password_${profileData.email.toLowerCase()}`, password || "qw123456");

      const userProfile: UserProfile = {
        id: uid,
        name: profileData.name,
        email: profileData.email,
        phone: profileData.phone,
        address: profileData.address,
        role: profileData.role,
        loyaltyPoints: 0,
      };

      const updatedList = [...users, userProfile];
      await persistLocalUsers(updatedList);

      setCurrentUser(userProfile);
      setUserId(uid);
      await AsyncStorage.setItem("qw_current_user", JSON.stringify(userProfile));

      await addAuditLogInternal("User registration (Local)", userProfile);
      return userProfile;
    }
  }

  async function loginUser(email: string, password?: string) {
    if (supabase) {
      // Supabase Login
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: password || "qw123456",
      });

      if (error) throw error;
      if (!data.user) throw new Error("Login failed");

      // sync profile fetches everything
      await syncUserProfile(data.user.id, data.user.email || "");
      
      const { data: profile } = await supabase.from("profiles").select("*").eq("id", data.user.id).single();
      const userProfile: UserProfile = {
        id: data.user.id,
        name: profile?.full_name || "User",
        email: profile?.email || email,
        phone: profile?.phone || "",
        address: profile?.address || "",
        role: (profile?.role || "customer") as UserRole,
        loyaltyPoints: profile?.loyalty_points || 0,
      };

      await addAuditLogInternal("User login (Supabase)", userProfile);
      return userProfile;
    } else {
      // Offline Local Login
      const localUser = users.find((u: UserProfile) => u.email.toLowerCase() === email.toLowerCase());
      if (!localUser) {
        throw new Error("Invalid email or password");
      }

      const storedPassword = await AsyncStorage.getItem(`qw_password_${email.toLowerCase()}`);
      if (password && storedPassword !== password) {
        throw new Error("Invalid email or password");
      }

      setCurrentUser(localUser);
      setUserId(localUser.id);
      await AsyncStorage.setItem("qw_current_user", JSON.stringify(localUser));

      await addAuditLogInternal("User login (Local)", localUser);
      return localUser;
    }
  }

  async function logout() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    
    // Clear session details
    if (currentUser) {
      await addAuditLogInternal("User logout", currentUser);
    }
    setCurrentUser(null);
    setUserId(null);
    await AsyncStorage.removeItem("qw_current_user");
  }

  // 6. Audit Logging Internals
  async function addAuditLogInternal(action: string, activeUser = currentUser) {
    const newLog: AuditLog = {
      id: "log_" + Math.random().toString(36).substring(2, 11),
      userId: activeUser?.id,
      userName: activeUser?.name || "Guest",
      action,
      timestamp: new Date().toISOString(),
    };

    const updatedLogs = [newLog, ...auditLogs].slice(0, 100);
    await persistLocalLogs(updatedLogs);

    if (supabase && activeUser?.id) {
      await supabase.from("audit_logs").insert({
        user_id: activeUser.id,
        user_name: activeUser.name,
        action,
      });
    }
  }

  async function addAuditLog(action: string) {
    await addAuditLogInternal(action);
  }

  // 7. Order Operations
  async function createOrder(orderData: {
    serviceType: ServiceType;
    pickupDate: string;
    pickupTime: string;
    specialInstructions?: string;
    estimatedCost: number;
    paymentMethod: PaymentMethod;
    pointsRedeemed?: number;
  }) {
    if (!currentUser) throw new Error("Authentication required");

    const orderId = "ord_" + Math.random().toString(36).substring(2, 11);
    
    // Deduct loyalty points if redeemed
    let finalCost = orderData.estimatedCost;
    let pointsToDeduct = orderData.pointsRedeemed || 0;
    if (pointsToDeduct > 0) {
      finalCost = Math.max(0, finalCost - pointsToDeduct);
      // Update customer profile points
      const updatedUser: UserProfile = {
        ...currentUser,
        loyaltyPoints: Math.max(0, currentUser.loyaltyPoints - pointsToDeduct),
      };
      setCurrentUser(updatedUser);
      await AsyncStorage.setItem("qw_current_user", JSON.stringify(updatedUser));
      
      const updatedUsersList = users.map((u: UserProfile) => (u.id === currentUser.id ? updatedUser : u));
      await persistLocalUsers(updatedUsersList);

      if (supabase) {
        await supabase
          .from("profiles")
          .update({ loyalty_points: updatedUser.loyaltyPoints })
          .eq("id", currentUser.id);
      }
    }

    const newOrder: Order = {
      id: orderId,
      customerId: currentUser.id,
      customerName: currentUser.name,
      serviceType: orderData.serviceType,
      status: "Pending",
      pickupDate: orderData.pickupDate,
      pickupTime: orderData.pickupTime,
      specialInstructions: orderData.specialInstructions,
      estimatedCost: finalCost,
      paymentMethod: orderData.paymentMethod,
      isPaid: false,
      qrCode: `QW-${orderId.substring(4, 9).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updatedOrders = [newOrder, ...orders];
    await persistLocalOrders(updatedOrders);

    if (supabase) {
      await supabase.from("orders").insert({
        id: orderId,
        customer_id: currentUser.id,
        customer_name: currentUser.name,
        service_type: orderData.serviceType,
        status: "Pending",
        pickup_date: orderData.pickupDate,
        pickup_time: orderData.pickupTime,
        special_instructions: orderData.specialInstructions,
        estimated_cost: finalCost,
        payment_method: orderData.paymentMethod,
        is_paid: false,
        qr_code: newOrder.qrCode,
      });
    }

    await addAuditLogInternal(`Booked order ${newOrder.qrCode} (${orderData.serviceType})`);
  }

  async function updateOrderStatus(orderId: string, status: OrderStatus) {
    let orderToUpdate = orders.find((o: Order) => o.id === orderId);
    if (!orderToUpdate) return;

    // Business Logic: deduct detergent/softener when washing starts
    let updatedInv = [...inventory];
    if (status === "Washing") {
      const weight = orderToUpdate.weight || 5.0; // default 5kg if not recorded yet
      const detergentUsed = Number((weight * 0.1).toFixed(2)); // 100ml per kg
      const softenerUsed = Number((weight * 0.05).toFixed(2)); // 50ml per kg

      updatedInv = inventory.map((item: InventoryItem) => {
        if (item.id === "detergent") {
          const newQty = Math.max(0, item.quantity - detergentUsed);
          return { ...item, quantity: Number(newQty.toFixed(2)), updatedAt: new Date().toISOString() };
        }
        if (item.id === "softener") {
          const newQty = Math.max(0, item.quantity - softenerUsed);
          return { ...item, quantity: Number(newQty.toFixed(2)), updatedAt: new Date().toISOString() };
        }
        if (item.id === "bags") {
          return { ...item, quantity: Math.max(0, item.quantity - 1), updatedAt: new Date().toISOString() };
        }
        return item;
      });

      await persistLocalInventory(updatedInv);
      if (supabase) {
        for (const item of updatedInv) {
          await supabase.from("inventory").upsert({
            id: item.id,
            name: item.name,
            quantity: item.quantity,
            unit: item.unit,
            updated_at: item.updatedAt,
          });
        }
      }
    }

    // Business Logic: award loyalty points when order is marked Delivered
    if (status === "Delivered") {
      // 10% cash back in points (e.g. 200 PHP order gives 20 points)
      const pointsEarned = Math.floor(orderToUpdate.estimatedCost / 10);
      const customer = users.find((u: UserProfile) => u.id === orderToUpdate?.customerId);
      
      if (customer) {
        const updatedCustomer: UserProfile = {
          ...customer,
          loyaltyPoints: customer.loyaltyPoints + pointsEarned,
        };
        const updatedUsersList = users.map((u: UserProfile) => (u.id === customer.id ? updatedCustomer : u));
        await persistLocalUsers(updatedUsersList);

        if (currentUser && currentUser.id === customer.id) {
          setCurrentUser(updatedCustomer);
          await AsyncStorage.setItem("qw_current_user", JSON.stringify(updatedCustomer));
        }

        if (supabase) {
          await supabase
            .from("profiles")
            .update({ loyalty_points: updatedCustomer.loyaltyPoints })
            .eq("id", customer.id);
        }
        
        await addAuditLogInternal(`Awarded ${pointsEarned} loyalty points to customer ${customer.name}`);
      }
    }

    // Mark paid if GCash/Maya/Card or marked Delivered (which implies COD collection)
    const shouldMarkPaid = 
      orderToUpdate.paymentMethod !== "Cash on Delivery" || 
      status === "Delivered";

    const updatedOrders = orders.map((o: Order) =>
      o.id === orderId
        ? {
            ...o,
            status,
            isPaid: o.isPaid || shouldMarkPaid,
            updatedAt: new Date().toISOString(),
          }
        : o
    );

    await persistLocalOrders(updatedOrders);

    if (supabase) {
      await supabase
        .from("orders")
        .update({
          status,
          is_paid: orderToUpdate.isPaid || shouldMarkPaid,
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId);
    }

    await addAuditLogInternal(`Updated order ${orderToUpdate.qrCode} status to '${status}'`);
  }

  async function updateOrderWeight(orderId: string, weight: number) {
    const targetOrder = orders.find((o: Order) => o.id === orderId);
    if (!targetOrder) return;

    // Re-estimate cost dynamically based on actual weight if needed
    // Standard rates: Wash & Fold: 35 PHP/kg, Wash & Dry: 50 PHP/kg, Dry Cleaning: 150 PHP/kg, Ironing: 30 PHP/kg
    let rate = 35;
    if (targetOrder.serviceType === "Wash & Dry") rate = 50;
    else if (targetOrder.serviceType === "Dry Cleaning") rate = 150;
    else if (targetOrder.serviceType === "Ironing") rate = 30;

    const newEstimatedCost = Math.max(targetOrder.estimatedCost, Math.round(weight * rate));

    const updatedOrders = orders.map((o: Order) =>
      o.id === orderId
        ? {
            ...o,
            weight,
            estimatedCost: newEstimatedCost,
            updatedAt: new Date().toISOString(),
          }
        : o
    );

    await persistLocalOrders(updatedOrders);

    if (supabase) {
      await supabase
        .from("orders")
        .update({
          weight,
          estimated_cost: newEstimatedCost,
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId);
    }

    await addAuditLogInternal(`Recorded weight of ${targetOrder.qrCode} as ${weight} kg (Cost adjusted to ${newEstimatedCost} PHP)`);
  }

  async function assignRider(orderId: string, riderId: string, riderName: string) {
    const orderToUpdate = orders.find((o: Order) => o.id === orderId);
    if (!orderToUpdate) return;

    const updatedOrders = orders.map((o: Order) =>
      o.id === orderId
        ? {
            ...o,
            riderId,
            riderName,
            status: (o.status === "Pending" ? "Pickup Scheduled" : o.status) as OrderStatus,
            updatedAt: new Date().toISOString(),
          }
        : o
    );

    await persistLocalOrders(updatedOrders);

    if (supabase) {
      await supabase
        .from("orders")
        .update({
          rider_id: riderId,
          rider_name: riderName,
          status: (orderToUpdate.status === "Pending" ? "Pickup Scheduled" : orderToUpdate.status) as OrderStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId);
    }

    await addAuditLogInternal(`Assigned rider ${riderName} to order ${orderToUpdate.qrCode}`);
  }

  async function cancelOrder(orderId: string) {
    const orderToUpdate = orders.find((o: Order) => o.id === orderId);
    if (!orderToUpdate) return;

    const updatedOrders = orders.filter((o: Order) => o.id !== orderId);
    await persistLocalOrders(updatedOrders);

    if (supabase) {
      await supabase.from("orders").delete().eq("id", orderId);
    }

    await addAuditLogInternal(`Cancelled order ${orderToUpdate.qrCode}`);
  }

  async function submitFeedback(orderId: string, rating: number, review: string, complaints?: string) {
    const orderToUpdate = orders.find((o: Order) => o.id === orderId);
    if (!orderToUpdate) return;

    const updatedOrders = orders.map((o: Order) =>
      o.id === orderId
        ? {
            ...o,
            rating,
            review,
            complaints,
            updatedAt: new Date().toISOString(),
          }
        : o
    );

    await persistLocalOrders(updatedOrders);

    if (supabase) {
      await supabase
        .from("orders")
        .update({
          rating,
          review,
          complaints,
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId);
    }

    await addAuditLogInternal(`Customer submitted feedback for order ${orderToUpdate.qrCode}: ${rating} stars`);
  }

  async function uploadProof(orderId: string, type: "pickup" | "delivery", proofBase64: string) {
    const orderToUpdate = orders.find((o: Order) => o.id === orderId);
    if (!orderToUpdate) return;

    const updatedOrders = orders.map((o: Order) =>
      o.id === orderId
        ? {
            ...o,
            [type === "pickup" ? "pickupProof" : "deliveryProof"]: proofBase64,
            updatedAt: new Date().toISOString(),
          }
        : o
    );

    await persistLocalOrders(updatedOrders);

    if (supabase) {
      await supabase
        .from("orders")
        .update({
          [type === "pickup" ? "pickup_proof" : "delivery_proof"]: proofBase64,
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId);
    }

    await addAuditLogInternal(`Uploaded ${type} proof for order ${orderToUpdate.qrCode}`);
  }

  async function recordSignature(orderId: string, signatureBase64: string) {
    const orderToUpdate = orders.find((o: Order) => o.id === orderId);
    if (!orderToUpdate) return;

    const updatedOrders = orders.map((o: Order) =>
      o.id === orderId
        ? {
            ...o,
            customerSignature: signatureBase64,
            updatedAt: new Date().toISOString(),
          }
        : o
    );

    await persistLocalOrders(updatedOrders);

    if (supabase) {
      await supabase
        .from("orders")
        .update({
          customer_signature: signatureBase64,
          updated_at: new Date().toISOString(),
        })
        .eq("id", orderId);
    }

    await addAuditLogInternal(`Captured customer signature for order ${orderToUpdate.qrCode}`);
  }

  // 8. Inventory updates
  async function updateInventoryQty(itemId: string, quantity: number) {
    const updatedInv = inventory.map((item: InventoryItem) =>
      item.id === itemId
        ? { ...item, quantity, updatedAt: new Date().toISOString() }
        : item
    );

    await persistLocalInventory(updatedInv);

    if (supabase) {
      const item = updatedInv.find((i: InventoryItem) => i.id === itemId);
      if (item) {
        await supabase.from("inventory").upsert({
          id: item.id,
          name: item.name,
          quantity: item.quantity,
          unit: item.unit,
          updated_at: item.updatedAt,
        });
      }
    }

    const item = inventory.find((i: InventoryItem) => i.id === itemId);
    await addAuditLogInternal(`Adjusted inventory of ${item?.name} to ${quantity} ${item?.unit}`);
  }

  // Helper for testing multiple roles locally
  function setTempRole(role: UserRole) {
    if (!currentUser) return;
    const updatedUser: UserProfile = {
      ...currentUser,
      role,
    };
    setCurrentUser(updatedUser);
    AsyncStorage.setItem("qw_current_user", JSON.stringify(updatedUser));
    
    // Also save in local list
    const updatedUsersList = users.map((u: UserProfile) => (u.id === currentUser.id ? updatedUser : u));
    persistLocalUsers(updatedUsersList);
    
    addAuditLogInternal(`Switched temporary role to: ${role}`);
  }

  const value = useMemo(
    () => ({
      currentUser,
      orders,
      inventory,
      auditLogs,
      users,
      databaseStatus,
      databaseMessage,
      registerUser,
      loginUser,
      logout,
      createOrder,
      updateOrderStatus,
      updateOrderWeight,
      assignRider,
      cancelOrder,
      submitFeedback,
      uploadProof,
      recordSignature,
      updateInventoryQty,
      addAuditLog,
      setTempRole,
    }),
    [currentUser, orders, inventory, auditLogs, users, databaseStatus, databaseMessage]
  );

  return <LaundryContext.Provider value={value}>{children}</LaundryContext.Provider>;
}

export function useFinance() {
  // Maintaining name useFinance for compatibility with existing imports across tabs, but returns Laundry context
  const context = useContext(LaundryContext);
  if (context === undefined) {
    throw new Error("useFinance must be used within a LaundryProvider");
  }
  return context;
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
  }).format(value);
}
