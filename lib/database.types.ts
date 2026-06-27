export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          phone: string;
          address: string;
          role: "customer" | "rider" | "staff" | "admin";
          loyalty_points: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          email: string;
          phone?: string;
          address?: string;
          role?: "customer" | "rider" | "staff" | "admin";
          loyalty_points?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          email?: string;
          phone?: string;
          address?: string;
          role?: "customer" | "rider" | "staff" | "admin";
          loyalty_points?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          customer_id: string | null;
          customer_name: string;
          service_type: "Wash & Fold" | "Wash & Dry" | "Dry Cleaning" | "Ironing";
          status: "Pending" | "Pickup Scheduled" | "Picked Up" | "Washing" | "Drying" | "Folding" | "Ready for Delivery" | "Delivered";
          pickup_date: string;
          pickup_time: string;
          special_instructions: string | null;
          estimated_cost: number;
          weight: number | null;
          rider_id: string | null;
          rider_name: string | null;
          payment_method: "Cash on Delivery" | "GCash" | "Maya" | "Credit/Debit Card";
          is_paid: boolean;
          rating: number | null;
          review: string | null;
          complaints: string | null;
          pickup_proof: string | null;
          delivery_proof: string | null;
          customer_signature: string | null;
          qr_code: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_id?: string | null;
          customer_name: string;
          service_type: "Wash & Fold" | "Wash & Dry" | "Dry Cleaning" | "Ironing";
          status: "Pending" | "Pickup Scheduled" | "Picked Up" | "Washing" | "Drying" | "Folding" | "Ready for Delivery" | "Delivered";
          pickup_date: string;
          pickup_time: string;
          special_instructions?: string | null;
          estimated_cost?: number;
          weight?: number | null;
          rider_id?: string | null;
          rider_name?: string | null;
          payment_method: "Cash on Delivery" | "GCash" | "Maya" | "Credit/Debit Card";
          is_paid?: boolean;
          rating?: number | null;
          review?: string | null;
          complaints?: string | null;
          pickup_proof?: string | null;
          delivery_proof?: string | null;
          customer_signature?: string | null;
          qr_code: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          customer_id?: string | null;
          customer_name?: string;
          service_type?: "Wash & Fold" | "Wash & Dry" | "Dry Cleaning" | "Ironing";
          status?: "Pending" | "Pickup Scheduled" | "Picked Up" | "Washing" | "Drying" | "Folding" | "Ready for Delivery" | "Delivered";
          pickup_date?: string;
          pickup_time?: string;
          special_instructions?: string | null;
          estimated_cost?: number;
          weight?: number | null;
          rider_id?: string | null;
          rider_name?: string | null;
          payment_method?: "Cash on Delivery" | "GCash" | "Maya" | "Credit/Debit Card";
          is_paid?: boolean;
          rating?: number | null;
          review?: string | null;
          complaints?: string | null;
          pickup_proof?: string | null;
          delivery_proof?: string | null;
          customer_signature?: string | null;
          qr_code?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      inventory: {
        Row: {
          id: string;
          name: string;
          quantity: number;
          unit: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          quantity?: number;
          unit: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          quantity?: number;
          unit?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          user_id: string | null;
          user_name: string;
          action: string;
          timestamp: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          user_name: string;
          action: string;
          timestamp?: string;
        };
        Update: {
          user_id?: string | null;
          user_name?: string;
          action?: string;
          timestamp?: string;
        };
        Relationships: [];
      };
    };
  };
};
