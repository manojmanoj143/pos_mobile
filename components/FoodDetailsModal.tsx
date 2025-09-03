import React, { useState, useEffect, useContext } from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { ThemeContext } from '../contexts/ThemeContext';
import { api } from '../services/api';
import { X, Plus, Minus, ShoppingCart } from 'lucide-react-native';

interface FoodDetailsModalProps {
  visible: boolean;
  item: any;
  onClose: () => void;
  onAddToCart: (item: any) => void;
}

export default function FoodDetailsModal({
  visible,
  item,
  onClose,
  onAddToCart,
}: FoodDetailsModalProps) {
  const { theme } = useContext(ThemeContext);
  const [quantity, setQuantity] = useState(1);
  const [selectedAddons, setSelectedAddons] = useState<any[]>([]);
  const [selectedCombos, setSelectedCombos] = useState<any[]>([]);
  const [totalPrice, setTotalPrice] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [itemDetails, setItemDetails] = useState<any>(null);

  useEffect(() => {
    if (visible && item) {
      fetchItemDetails();
    }
  }, [visible, item]);

  useEffect(() => {
    if (itemDetails) {
        calculateTotalPrice();
    }
  }, [quantity, selectedAddons, selectedCombos, itemDetails]);

  const fetchItemDetails = async () => {
    if (!item) return;
    
    setIsLoading(true);
    try {
      const response = await api.get(`/api/items/${encodeURIComponent(item.item_name)}`);
      setItemDetails(response.data);
      setTotalPrice(response.data.price_list_rate || 0);
      setQuantity(1);
      setSelectedAddons([]);
      setSelectedCombos([]);
    } catch (error) {
      console.error('Error fetching item details:', error);
      setItemDetails(item); // Fallback to basic item data
      setTotalPrice(item.price || 0);
    } finally {
      setIsLoading(false);
    }
  };

  const calculateTotalPrice = () => {
    if (!itemDetails) return;

    let basePrice = parseFloat(itemDetails.price_list_rate || 0);
    let addonPrice = selectedAddons.reduce((sum, addon) => sum + (parseFloat(addon.price) * (addon.quantity || 1)), 0);
    let comboPrice = selectedCombos.reduce((sum, combo) => sum + (parseFloat(combo.price) * (combo.quantity || 1)), 0);

    const itemTotal = (basePrice + addonPrice + comboPrice) * quantity;
    setTotalPrice(itemTotal);
  };

  const handleAddonToggle = (addon: any) => {
    setSelectedAddons(prev => {
      const existing = prev.find(a => a.name === addon.name1);
      if (existing) {
        return prev.filter(a => a.name !== addon.name1);
      } else {
        return [...prev, { name: addon.name1, price: addon.price, quantity: 1, image: addon.addon_image }];
      }
    });
  };
  
  const handleComboToggle = (combo: any) => {
    setSelectedCombos(prev => {
      const existing = prev.find(c => c.name === combo.name1);
      if (existing) {
        return prev.filter(c => c.name !== combo.name1);
      } else {
        return [...prev, { name: combo.name1, price: combo.price, quantity: 1, image: combo.combo_image }];
      }
    });
  };

  const handleAddToCartPress = () => {
    if (!itemDetails) return;
    const customizedItem = {
      id: `${itemDetails._id || itemDetails.item_name}-${Date.now()}`,
      name: itemDetails.item_name,
      price: totalPrice / quantity, // Unit price with customizations
      quantity,
      image: itemDetails.image,
      addons: selectedAddons,
      combos: selectedCombos,
      basePrice: parseFloat(itemDetails.price_list_rate || 0),
    };
    onAddToCart(customizedItem);
  };

  const styles = getStyles(theme);

  if (!item) return null;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Customize Item</Text>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}><X size={24} color={theme.colors.text} /></TouchableOpacity>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={styles.loadingText}>Loading item details...</Text>
          </View>
        ) : itemDetails && (
          <ScrollView style={styles.content}>
            <View style={styles.itemHeader}>
              <Image source={{ uri: itemDetails.image }} style={styles.itemImage} resizeMode="cover"/>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{itemDetails.item_name}</Text>
                <Text style={styles.basePrice}>Base Price: ₹{(parseFloat(itemDetails.price_list_rate) || 0).toFixed(2)}</Text>
                {itemDetails.description && <Text style={styles.itemDescription}>{itemDetails.description}</Text>}
              </View>
            </View>

            {itemDetails.addons?.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Add-ons</Text>
                {itemDetails.addons.map((addon: any, index: number) => (
                  <TouchableOpacity
                    key={index}
                    style={[styles.optionItem, selectedAddons.some(a => a.name === addon.name1) && styles.optionItemActive]}
                    onPress={() => handleAddonToggle(addon)}
                  >
                    <Image source={{ uri: addon.addon_image || 'https://placehold.co/60x60/EEE/31343C?text=Addon' }} style={styles.optionImage} />
                    <View style={styles.optionInfo}>
                      <Text style={styles.optionName}>{addon.name1}</Text>
                      <Text style={styles.optionPrice}>+ ₹{parseFloat(addon.price).toFixed(2)}</Text>
                    </View>
                    <View style={styles.checkBox}>
                      {selectedAddons.some(a => a.name === addon.name1) && <Plus size={16} color={theme.colors.primary} />}
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}

             {itemDetails.combos?.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Available Combos</Text>
                {itemDetails.combos.map((combo: any, index: number) => (
                  <TouchableOpacity
                    key={index}
                    style={[styles.optionItem, selectedCombos.some(c => c.name === combo.name1) && styles.optionItemActive]}
                    onPress={() => handleComboToggle(combo)}
                  >
                    <Image source={{ uri: combo.combo_image || 'https://placehold.co/60x60/EEE/31343C?text=Combo' }} style={styles.optionImage} />
                    <View style={styles.optionInfo}>
                      <Text style={styles.optionName}>{combo.name1}</Text>
                      <Text style={styles.optionPrice}>+ ₹{parseFloat(combo.price).toFixed(2)}</Text>
                    </View>
                    <View style={styles.checkBox}>
                      {selectedCombos.some(c => c.name === combo.name1) && <Plus size={16} color={theme.colors.primary} />}
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Quantity</Text>
              <View style={styles.quantityContainer}>
                <TouchableOpacity style={styles.quantityButton} onPress={() => setQuantity(Math.max(1, quantity - 1))}><Minus size={20} color={theme.colors.primary} /></TouchableOpacity>
                <Text style={styles.quantityText}>{quantity}</Text>
                <TouchableOpacity style={styles.quantityButton} onPress={() => setQuantity(quantity + 1)}><Plus size={20} color={theme.colors.primary} /></TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        )}

        <View style={styles.bottomSection}>
          <View style={styles.totalContainer}>
            <Text style={styles.totalLabel}>Total Price:</Text>
            <Text style={styles.totalPrice}>₹{totalPrice.toFixed(2)}</Text>
          </View>
          <TouchableOpacity style={styles.addToCartButton} onPress={handleAddToCartPress} disabled={isLoading}>
            <ShoppingCart size={20} color="#fff" />
            <Text style={styles.addToCartText}>Add to Cart</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const getStyles = (theme: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 50, paddingBottom: 16, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: theme.colors.border, backgroundColor: theme.colors.surface },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: theme.colors.text },
  closeButton: { padding: 8 },
  content: { flex: 1, padding: 16 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 16, fontSize: 16, color: theme.colors.textSecondary },
  itemHeader: { marginBottom: 24 },
  itemImage: { width: '100%', height: 200, borderRadius: 12, marginBottom: 16 },
  itemInfo: { paddingHorizontal: 4 },
  itemName: { fontSize: 24, fontWeight: 'bold', color: theme.colors.text, marginBottom: 8 },
  basePrice: { fontSize: 18, fontWeight: '600', color: theme.colors.primary, marginBottom: 8 },
  itemDescription: { fontSize: 14, color: theme.colors.textSecondary, lineHeight: 20 },
  section: { marginBottom: 24, backgroundColor: theme.colors.surface, borderRadius: 12, padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: theme.colors.text, marginBottom: 16 },
  optionItem: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.background, marginBottom: 8 },
  optionItemActive: { borderColor: theme.colors.primary, backgroundColor: `${theme.colors.primary}10` },
  optionImage: { width: 50, height: 50, borderRadius: 8, marginRight: 12 },
  optionInfo: { flex: 1 },
  optionName: { fontSize: 16, fontWeight: '600', color: theme.colors.text },
  optionPrice: { fontSize: 14, color: theme.colors.primary, fontWeight: '600' },
  checkBox: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: theme.colors.primary, justifyContent: 'center', alignItems: 'center' },
  quantityContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  quantityButton: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: theme.colors.primary, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background },
  quantityText: { fontSize: 20, fontWeight: 'bold', color: theme.colors.text, marginHorizontal: 24, minWidth: 40, textAlign: 'center' },
  bottomSection: { padding: 16, backgroundColor: theme.colors.surface, borderTopWidth: 1, borderTopColor: theme.colors.border },
  totalContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  totalLabel: { fontSize: 18, fontWeight: '600', color: theme.colors.text },
  totalPrice: { fontSize: 24, fontWeight: 'bold', color: theme.colors.primary },
  addToCartButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.primary, paddingVertical: 16, borderRadius: 12, elevation: 8 },
  addToCartText: { color: '#fff', fontSize: 18, fontWeight: 'bold', marginLeft: 8 },
});

