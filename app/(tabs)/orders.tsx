// orders.tsx
import React, { useState, useContext, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
  SafeAreaView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useFocusEffect } from 'expo-router';
import 'react-native-get-random-values';
import { CartContext } from '../../contexts/CartContext';
import { ThemeContext } from '../../contexts/ThemeContext';
import Navbar from '../../components/Navbar';
import { api } from '../../services/api';

// Error Boundary Component
class ErrorBoundary extends React.Component<{children: React.ReactNode}, { hasError: boolean; error: Error | null }> {
  state = { hasError: false, error: null };
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("Error caught in ErrorBoundary:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Something went wrong.</Text>
          <Text style={styles.errorMessage}>{this.state.error?.message || "Unknown error occurred."}</Text>
        </View>
      );
    }
    return this.props.children;
  }
}

export default function OrdersScreen() {
  const { theme } = useContext(ThemeContext);
  const router = useRouter();
  const [tables, setTables] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [warningMessage, setWarningMessage] = useState("");
  const [bookedChairs, setBookedChairs] = useState<Record<number, number[]>>({});
  const [reservations, setReservations] = useState<any[]>([]);
  const [selectedChairs, setSelectedChairs] = useState<Record<number, number[]>>({});
  const [savedOrders, setSavedOrders] = useState<any[]>([]);

  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        try {
          setLoading(true);
          const savedReservations = await AsyncStorage.getItem("reservations");
          setReservations(savedReservations ? JSON.parse(savedReservations) : []);
        } catch (e) {
          console.error("Error loading data from storage:", e);
          setError("Failed to load data");
        } finally {
          setLoading(false);
        }
      };
      loadData();
      fetchTables();
      fetchActiveOrders();
    }, [])
  );

  const fetchActiveOrders = async () => {
    try {
      const response = await api.get('/api/activeorders');
      const orders = response.data || [];
      setSavedOrders(orders);
      const chairs: Record<number, number[]> = {};
      orders.forEach((order: any) => {
        if (order.tableNumber && order.chairsBooked) {
          const tableNum = parseInt(order.tableNumber);
          if (!chairs[tableNum]) chairs[tableNum] = [];
          chairs[tableNum].push(...order.chairsBooked);
        }
      });
      setBookedChairs(chairs);
      await AsyncStorage.setItem("bookedChairs", JSON.stringify(chairs));
    } catch (err) {
      console.error("Error fetching active orders:", err);
    }
  };

  const fetchTables = async () => {
    try {
      const response = await api.get('/api/tables');
      const data = response.data;
      const sortedTables = (data.message || []).sort(
        (a: any, b: any) => parseInt(a.table_number) - parseInt(b.table_number)
      );
      setTables(sortedTables);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch tables');
    } finally {
      setLoading(false);
    }
  };

  const getReservedChairNumbers = (tableNumber: number) => {
    return reservations.filter(res => String(res.tableNumber) === String(tableNumber)).flatMap(res => res.chairs || []);
  };

  const getChairStatus = (table: any, chairNumber: number) => {
    const tableNum = parseInt(table.table_number);
    const isBooked = bookedChairs[tableNum]?.includes(chairNumber);
    const isReserved = getReservedChairNumbers(tableNum).includes(chairNumber);
    
    if (isBooked) return "booked";
    if (isReserved) return "reserved";
    return "available";
  };

  const handleChairClick = (tableNumber: number, chairNumber: number, status: string) => {
    if (status === "booked") {
      const order = savedOrders.find(
        (o) => String(o.tableNumber) === String(tableNumber) && o.chairsBooked?.includes(chairNumber)
      );
      if (order) handleViewOrder(order);
    } else if (status === "available") {
      setSelectedChairs((prev) => {
        const currentTableSelection = prev[tableNumber] || [];
        const isSelected = currentTableSelection.includes(chairNumber);
        
        const otherTableSelected = Object.keys(prev).some(key => key !== String(tableNumber) && prev[parseInt(key)].length > 0);
        if(!isSelected && otherTableSelected) {
            setWarningMessage("Please select chairs from only one table at a time.");
            return prev;
        }

        const newSelection = isSelected
          ? currentTableSelection.filter((c) => c !== chairNumber)
          : [...currentTableSelection, chairNumber];
        
        const updated = { ...prev, [tableNumber]: newSelection };
        if (newSelection.length === 0) {
            delete updated[tableNumber];
        }
        return updated;
      });
    } else {
        setWarningMessage("This chair is currently reserved.");
    }
  };

  const calculateOrderSubtotal = (items: any[]) => {
    if (!Array.isArray(items)) return 0;
    return items.reduce((sum, item) => sum + ((item.price * item.quantity) || 0), 0);
  };

  const handleViewOrder = (existingOrder: any) => {
    if (!existingOrder) {
      setWarningMessage("No existing order found for this table.");
      return;
    }
    router.push({
      pathname: '/(tabs)/',
      params: { 
        existingOrder: JSON.stringify(existingOrder),
        tableNumber: String(existingOrder.tableNumber),
        chairsBooked: JSON.stringify(existingOrder.chairsBooked),
      },
    });
  };

  const handleGoToOrder = () => {
    const tableNumbers = Object.keys(selectedChairs).filter(key => selectedChairs[parseInt(key)].length > 0);
    if (tableNumbers.length !== 1) {
      setWarningMessage("Please select chairs from exactly one table.");
      return;
    }
    const tableNumber = tableNumbers[0];
    const chairsToBook = selectedChairs[parseInt(tableNumber)];

    router.push({
      pathname: '/(tabs)/',
      params: {
        tableNumber: tableNumber,
        chairsBooked: JSON.stringify(chairsToBook),
      }
    });
    setSelectedChairs({});
  };

  const totalSelectedChairs = Object.values(selectedChairs).reduce((sum, chairs) => sum + chairs.length, 0);

  if (loading) {
    return <View style={styles.loadingContainer}><ActivityIndicator size="large" color={theme.colors.primary} /></View>;
  }
  if (error) {
    return <View style={styles.loadingContainer}><Text style={styles.errorText}>Error: {error}</Text></View>;
  }

  return (
    <ErrorBoundary>
      <SafeAreaView style={styles.container}>
        <Navbar />
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Select a Table</Text>
          {totalSelectedChairs > 0 && (
            <TouchableOpacity style={styles.goToOrderBtn} onPress={handleGoToOrder}>
              <Text style={styles.goToOrderText}>
                Go to Order ({totalSelectedChairs} Chair{totalSelectedChairs > 1 ? "s" : ""})
              </Text>
            </TouchableOpacity>
          )}
        </View>
        {warningMessage && (
          <View style={styles.warning}>
            <Text style={styles.warningText}>{warningMessage}</Text>
            <TouchableOpacity onPress={() => setWarningMessage("")}><Text style={styles.closeBtn}>Close</Text></TouchableOpacity>
          </View>
        )}
        <ScrollView style={styles.main}>
          <View style={styles.row}>
            {tables.map((table) => {
              const tableNumber = parseInt(table.table_number);
              const tableOrders = savedOrders.filter(o => String(o.tableNumber) === String(tableNumber));
              return (
                <View key={tableNumber} style={styles.col}>
                  <View style={styles.card}>
                    <Text style={styles.tableTitle}>Table {tableNumber}</Text>
                    <View style={styles.tableBox}>
                        {Array.from({ length: table.number_of_chairs }).map((_, i) => {
                            const chairNumber = i + 1;
                            const status = getChairStatus(table, chairNumber);
                            const isSelected = selectedChairs[tableNumber]?.includes(chairNumber);
                            return (
                                <TouchableOpacity key={chairNumber} onPress={() => handleChairClick(tableNumber, chairNumber, status)}>
                                    <View style={[styles.chair, styles[status], isSelected && styles.selected]}/>
                                </TouchableOpacity>
                            )
                        })}
                    </View>
                    {tableOrders.length > 0 && (
                      <View style={styles.ordersInfo}>
                        {tableOrders.map((order, index) => (
                           <TouchableOpacity key={index} style={styles.viewOrderBtn} onPress={() => handleViewOrder(order)}>
                            <Text style={styles.orderText}>
                              Chairs: {order.chairsBooked.join(", ")} | Total: ₹{calculateOrderSubtotal(order.cartItems || []).toFixed(2)}
                            </Text>
                            <Text style={styles.viewOrderText}>View/Edit Order</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
        <View style={styles.legend}>
            <View style={styles.legendItem}><View style={[styles.colorBox, styles.available]} /><Text>Available</Text></View>
            <View style={styles.legendItem}><View style={[styles.colorBox, styles.booked]} /><Text>Booked</Text></View>
            <View style={styles.legendItem}><View style={[styles.colorBox, styles.reserved]} /><Text>Reserved</Text></View>
            <View style={styles.legendItem}><View style={[styles.colorBox, styles.selected]} /><Text>Selected</Text></View>
        </View>
      </SafeAreaView>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f0f2f5' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#dee2e6' },
    headerTitle: { fontSize: 20, fontWeight: 'bold' },
    goToOrderBtn: { backgroundColor: '#28a745', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 5 },
    goToOrderText: { color: '#fff', fontWeight: 'bold' },
    warning: { backgroundColor: '#fff3cd', padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    warningText: { color: '#856404', flex: 1 },
    closeBtn: { color: '#007bff', fontWeight: 'bold' },
    main: { flex: 1 },
    row: { flexDirection: 'row', flexWrap: 'wrap', padding: 8 },
    col: { width: '50%', padding: 8 },
    card: { backgroundColor: '#fff', borderRadius: 8, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3, minHeight: 180 },
    tableTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 12, textAlign: 'center' },
    tableBox: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', marginBottom: 8, minHeight: 60 },
    chair: { width: 25, height: 25, borderRadius: 12.5, margin: 4, borderWidth: 2 },
    booked: { backgroundColor: '#dc3545', borderColor: '#b21f2d' },
    reserved: { backgroundColor: '#fd7e14', borderColor: '#d36208' },
    available: { backgroundColor: '#28a745', borderColor: '#1c7430' },
    selected: { backgroundColor: '#007bff', borderColor: '#0056b3' },
    ordersInfo: { marginTop: 8, borderTopWidth: 1, borderTopColor: '#eee', paddingTop: 8 },
    viewOrderBtn: { marginTop: 4, padding: 4, backgroundColor: '#e9ecef', borderRadius: 4 },
    orderText: { fontSize: 12, color: '#6c757d', textAlign: 'center' },
    viewOrderText: { color: '#007bff', fontWeight: 'bold', fontSize: 12, textAlign: 'center' },
    legend: { flexDirection: 'row', justifyContent: 'space-around', padding: 10, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#dee2e6' },
    legendItem: { flexDirection: 'row', alignItems: 'center' },
    colorBox: { width: 15, height: 15, marginRight: 5, borderRadius: 3 },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
    errorTitle: { fontSize: 20, color: '#dc3545', marginBottom: 8, fontWeight: 'bold' },
    errorMessage: { fontSize: 16, color: '#dc3545', textAlign: 'center' },
    errorText: { color: '#dc3545', fontSize: 18 },
});