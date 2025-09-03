// index.tsx
import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { UserContext } from '../../contexts/UserContext';
import { CartContext } from '../../contexts/CartContext';
import { ThemeContext } from '../../contexts/ThemeContext';
import { api } from '../../services/api';
import { useRouter, useLocalSearchParams } from 'expo-router';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';
import { Search, ShoppingCart, Save, Info } from 'lucide-react-native';
import FoodDetailsModal from '../../components/FoodDetailsModal';
import Navbar from '../../components/Navbar';

export default function PosScreen() {
  const { user } = useContext(UserContext);
  const { cart, setCart, addToCart, getTotalAmount, getItemCount, clearCart } = useContext(CartContext);
  const { theme } = useContext(ThemeContext);
  const router = useRouter();
  const params = useLocalSearchParams();
  const { existingOrder, tableNumber, chairsBooked } = params;

  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [filteredItems, setFilteredItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All Items');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [showFoodDetails, setShowFoodDetails] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  // Order context from navigation
  const [orderId, setOrderId] = useState<string | null>(null);
  const [tableInfo, setTableInfo] = useState({ tableNumber: '', chairsBooked: [] });

  // Customer info
  const [customerName, setCustomerName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  useEffect(() => {
    if (!user) {
      router.replace('/login');
      return;
    }
    fetchMenuItems();
  }, [user]);

  useEffect(() => {
    if (existingOrder) {
      try {
        const existing = JSON.parse(existingOrder as string);
        setCart(existing.cartItems || []);
        setCustomerName(existing.customerName || '');
        setPhoneNumber(existing.phoneNumber || '');
        setAddress(existing.deliveryAddress?.location || '');
        setEmail(existing.email || '');
        setOrderId(existing.orderId || null);
      } catch(e) {
        console.error("Failed to parse existing order:", e);
        Alert.alert("Error", "Could not load the existing order details.");
      }
    } else if (tableNumber) {
      // It's a new order from a table, so clear previous cart state
      clearCart();
      setCustomerName('');
      setPhoneNumber('');
      setAddress('');
      setEmail('');
      setOrderId(null);
    } else {
      setTableInfo({ tableNumber: '', chairsBooked: [] });
    }
  }, [existingOrder, tableNumber, chairsBooked]);

  useEffect(() => {
    if (tableNumber) {
      try {
        setTableInfo({
          tableNumber: tableNumber as string,
          chairsBooked: JSON.parse(chairsBooked as string || '[]'),
        });
      } catch (e) {
        console.error("Failed to parse chairsBooked", e)
      }
    } else {
      setTableInfo({ tableNumber: '', chairsBooked: [] });
    }
  }, [tableNumber, chairsBooked]);

  useEffect(() => {
    filterItems();
  }, [menuItems, selectedCategory, searchQuery]);

  const fetchMenuItems = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/api/items');
      const items = response.data.map((item: any) => ({
        ...item,
        id: item._id || item.item_name,
        image: item.image || 'https://placehold.co/150x120/e0e0e0/777?text=No+Image',
        price: parseFloat(item.price_list_rate) || 0,
        kitchen: item.kitchen || 'Main Kitchen',  // Ensure kitchen is set
      }));
      
      setMenuItems(items);
      setFilteredItems(items);
      
      const uniqueCategories = ['All Items', ...new Set(items.map((item: any) => item.item_group || 'Uncategorized'))];
      setCategories(uniqueCategories);
    } catch (error) {
      console.error('Error fetching menu items:', error);
      Alert.alert('Error', 'Failed to load menu items');
    } finally {
      setIsLoading(false);
    }
  };

  const filterItems = () => {
    let filtered = [...menuItems];
    
    if (selectedCategory !== 'All Items') {
      filtered = filtered.filter(item => (item.item_group || 'Uncategorized') === selectedCategory);
    }
    
    if (searchQuery.trim()) {
      filtered = filtered.filter(item =>
        item.item_name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    setFilteredItems(filtered);
  };

  const handleItemPress = (item: any) => {
    setSelectedItem(item);
    setShowFoodDetails(true);
  };

  const handleAddToCart = (customizedItem: any) => {
    // Ensure customizedItem has necessary fields
    const itemWithDefaults = {
      ...customizedItem,
      basePrice: customizedItem.price || selectedItem.price,
      totalPrice: (customizedItem.price || selectedItem.price) * (customizedItem.quantity || 1),
      kitchen: customizedItem.kitchen || selectedItem.kitchen || 'Main Kitchen',
      quantity: customizedItem.quantity || 1,
    };
    addToCart(itemWithDefaults);
    setShowFoodDetails(false);
    Alert.alert('Success', 'Item added to cart!');
  };

  const createOrderPayload = () => {
    const currentOrderId = orderId || uuidv4();
    if (!orderId) setOrderId(currentOrderId);

    // Ensure each cart item has totalPrice and basePrice
    const preparedCart = cart.map(item => ({
      ...item,
      basePrice: item.basePrice || item.price,
      totalPrice: item.totalPrice || (item.basePrice || item.price) * (item.quantity || 1),
      kitchen: item.kitchen || 'Main Kitchen',
    }));

    return {
      orderId: currentOrderId,
      customerName: customerName || "N/A",
      tableNumber: tableInfo.tableNumber || "N/A",
      chairsBooked: tableInfo.chairsBooked,
      phoneNumber: phoneNumber || "N/A",
      email: email || "N/A",
      deliveryAddress: { location: address },
      cartItems: preparedCart,
      timestamp: new Date().toISOString(),
      orderType: tableInfo.tableNumber ? "Dine In" : "Takeaway",
      status: "Pending",
    };
  };

  const handleSaveOrder = async () => {
    if (cart.length === 0) {
      Alert.alert("Empty Cart", "Cannot save an empty order.");
      return;
    }
    
    const orderPayload = createOrderPayload();

    try {
      setIsLoading(true);
      await api.post('/api/kitchen-saved', orderPayload); // Notify kitchen
      
      // Save or update active order
      if (orderId) {
        await api.put(`/api/activeorders/${orderId}`, orderPayload);
      } else {
        await api.post('/api/activeorders', orderPayload);
      }
      
      Alert.alert("Order Saved", "The order has been saved and sent to the kitchen.", [
        { text: "OK", onPress: () => {
          clearCart();
          setTableInfo({ tableNumber: '', chairsBooked: [] });
          router.replace('/(tabs)/orders');
        }}
      ]);
    } catch (error: any) {
      console.error("Error saving order:", error);
      Alert.alert("Save Failed", error.response?.data?.message || "Could not save the order.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckout = () => {
    if (cart.length === 0) {
      Alert.alert('Empty Cart', 'Please add items to cart before checkout');
      return;
    }
    
    const billDetails = {
      customer: {
        name: customerName,
        phone: phoneNumber,
        email: email,
        address: address,
      },
      items: cart,
      totalAmount: getTotalAmount(),
    };
    
    Alert.alert(
      'Choose Payment Method',
      'How would you like to pay?',
      [
        { 
          text: 'Cash', 
          onPress: () => {
            router.push({ pathname: '/cash', params: { billDetails: JSON.stringify(billDetails) } });
            clearCart();
          } 
        },
        { 
          text: 'Card', 
          onPress: () => {
            router.push({ pathname: '/card', params: { billDetails: JSON.stringify(billDetails) } });
            clearCart();
          } 
        },
        { 
          text: 'Clear Cart', 
          style: 'destructive',
          onPress: () => {
            clearCart();
            Alert.alert('Cart Cleared', 'Your cart has been emptied.');
          } 
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const styles = getStyles(theme);

  if (!user) {
    return (
        <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
    );
  }

  return (
    <View style={styles.container}>
      <Navbar />
      
      <View style={styles.content}>
        <ScrollView>
            {/* Table Info Header */}
            {tableInfo.tableNumber && (
                <View style={styles.tableInfoContainer}>
                    <Info size={18} color={theme.colors.primary} />
                    <Text style={styles.tableInfoText}>
                        Order for Table: {tableInfo.tableNumber} (Chairs: {tableInfo.chairsBooked.join(', ')})
                    </Text>
                </View>
            )}

          {/* Search and Categories */}
          <View style={styles.searchSection}>
            <View style={styles.searchContainer}>
              <Search size={20} color="#666" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search menu items..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholderTextColor="#666"
              />
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesContainer}>
            {categories.map((category) => (
              <TouchableOpacity
                key={category}
                style={[
                  styles.categoryButton,
                  selectedCategory === category && styles.categoryButtonActive,
                ]}
                onPress={() => setSelectedCategory(category)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    selectedCategory === category && styles.categoryTextActive,
                  ]}
                >
                  {category}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Menu Items Grid */}
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Loading menu items...</Text>
            </View>
          ) : (
            <View style={styles.menuGrid}>
              {filteredItems.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.menuCard}
                  onPress={() => handleItemPress(item)}
                >
                  <Image source={{ uri: item.image }} style={styles.menuImage} />
                  <View style={styles.menuInfo}>
                    <Text style={styles.menuTitle} numberOfLines={2}>{item.item_name}</Text>
                    <Text style={styles.menuPrice}>₹{item.price.toFixed(2)}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Customer Info */}
          <View style={styles.customerSection}>
            <Text style={styles.sectionTitle}>Customer Information</Text>
            <TextInput
              style={styles.input}
              placeholder="Customer Name"
              value={customerName}
              onChangeText={setCustomerName}
              placeholderTextColor="#666"
            />
            <TextInput
              style={styles.input}
              placeholder="Phone Number"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
              placeholderTextColor="#666"
            />
            <TextInput
              style={styles.input}
              placeholder="Email (optional)"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              placeholderTextColor="#666"
            />
            <TextInput
              style={styles.input}
              placeholder="Address (optional)"
              value={address}
              onChangeText={setAddress}
              multiline
              placeholderTextColor="#666"
            />
          </View>
        </ScrollView>
      </View>

      {/* Cart Summary */}
      {cart.length > 0 && (
        <View style={styles.cartSummary}>
          <View style={styles.cartInfo}>
            <Text style={styles.cartText}>
              {getItemCount()} items • ₹{getTotalAmount().toFixed(2)}
            </Text>
          </View>
          {tableInfo.tableNumber && (
             <TouchableOpacity style={styles.saveButton} onPress={handleSaveOrder}>
                <Save size={20} color="#fff" />
                <Text style={styles.checkoutButtonText}>Save</Text>
             </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.checkoutButton} onPress={handleCheckout}>
            <ShoppingCart size={20} color="#fff" />
            <Text style={styles.checkoutButtonText}>Checkout</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Food Details Modal */}
      <FoodDetailsModal
        visible={showFoodDetails}
        item={selectedItem}
        onClose={() => setShowFoodDetails(false)}
        onAddToCart={handleAddToCart}
      />
    </View>
  );
}

const getStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  tableInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${theme.colors.primary}20`,
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  tableInfoText: {
    color: theme.colors.primary,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  searchSection: {
    marginBottom: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 48,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: theme.colors.text,
  },
  categoriesContainer: {
    marginBottom: 16,
  },
  categoryButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    marginRight: 12,
    borderRadius: 20,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  categoryButtonActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  categoryText: {
    fontSize: 14,
    color: theme.colors.text,
    fontWeight: '500',
  },
  categoryTextActive: {
    color: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: theme.colors.textSecondary,
  },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  menuCard: {
    width: '48%',
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  menuImage: {
    width: '100%',
    height: 120,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  menuInfo: {
    padding: 12,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 4,
    minHeight: 34, // for 2 lines
  },
  menuPrice: {
    fontSize: 16,
    color: theme.colors.primary,
    fontWeight: 'bold',
  },
  customerSection: {
    marginBottom: 100, // Space for cart summary
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 16,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    fontSize: 16,
    color: theme.colors.text,
  },
  cartSummary: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  cartInfo: {
    flex: 1,
  },
  cartText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ff9800', // Orange color for save
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    marginRight: 8,
  },
  checkoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
  },
  checkoutButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    marginLeft: 8,
  },
});