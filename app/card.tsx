import React, { useState, useContext, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
  StyleSheet,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ThemeContext } from '@/contexts/ThemeContext';
import { api } from '@/services/api';
import { ArrowLeft, CreditCard, Printer, Mail, Receipt, Shuffle } from 'lucide-react-native';

export default function CardPayment() {
  const router = useRouter();
  const { billDetails } = useLocalSearchParams();
  const { theme } = useContext(ThemeContext);

  const [parsedBillDetails, setParsedBillDetails] = useState<any>(null);
  const [transactionNumber, setTransactionNumber] = useState('');
  const [cardData, setCardData] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [emailAddress, setEmailAddress] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (billDetails) {
      try {
        const details = JSON.parse(billDetails as string);
        setParsedBillDetails(details);
        setEmailAddress(details.customer?.email || '');
      } catch (error) {
        console.error('Error parsing bill details:', error);
        Alert.alert('Error', 'Invalid bill details');
        router.back();
      }
    }
  }, [billDetails]);

  useEffect(() => {
    // Detect card swipe pattern
    if (transactionNumber.startsWith('%B') && transactionNumber.includes('?')) {
      parseCardData(transactionNumber);
    }
  }, [transactionNumber]);

  const parseCardData = (swipeData: string) => {
    try {
      // Parse card swipe data (simplified version)
      const parts = swipeData.split('^');
      if (parts.length >= 2) {
        const cardNumber = parts[0].substring(2); // Remove %B
        const nameData = parts[1];
        
        setCardData({
          cardNumber: cardNumber,
          holderName: nameData.replace(/\//g, ' ').trim(),
        });
      }
    } catch (error) {
      console.error('Error parsing card data:', error);
    }
  };

  const simulateCardSwipe = () => {
    const fakeSwipeData = '%B4111111111111111^DOE/JOHN^2512101?';
    setTransactionNumber(fakeSwipeData);
    Alert.alert('Test Card Swiped', 'Simulated card swipe data entered');
  };

  const processPayment = async () => {
    if (!transactionNumber.trim()) {
      Alert.alert('Error', 'Please enter transaction number or swipe card');
      return;
    }

    setIsProcessing(true);
    try {
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      Alert.alert('Success', 'Payment processed successfully!', [
        { text: 'OK', onPress: () => setShowModal(true) }
      ]);
    } catch (error) {
      console.error('Payment error:', error);
      Alert.alert('Error', 'Payment processing failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const generateReceipt = () => {
    if (!parsedBillDetails) return '';

    const date = new Date().toLocaleString();
    const subtotal = parsedBillDetails.totalAmount * 0.9;
    const vat = parsedBillDetails.totalAmount * 0.1;
    const maskedCard = cardData ? 
      `****-****-****-${cardData.cardNumber.slice(-4)}` : 
      'Card Payment';

    return `
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            .header { text-align: center; margin-bottom: 20px; }
            .section { margin-bottom: 15px; }
            .items { width: 100%; border-collapse: collapse; }
            .items th, .items td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            .items th { background-color: #f2f2f2; }
            .totals { text-align: right; margin-top: 20px; }
            .total-row { margin-bottom: 5px; }
            .card-info { background-color: #f8f9fa; padding: 10px; border-radius: 5px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h2>Restaurant Name</h2>
            <p>123 Main Street, City</p>
            <p>Phone: (555) 123-4567</p>
          </div>

          <div class="section">
            <h3>Receipt</h3>
            <p>Date: ${date}</p>
            <p>Payment Method: Card</p>
          </div>

          ${parsedBillDetails.customer?.name ? `
          <div class="section">
            <h3>Customer Details</h3>
            <p>Name: ${parsedBillDetails.customer.name}</p>
            ${parsedBillDetails.customer.phone ? `<p>Phone: ${parsedBillDetails.customer.phone}</p>` : ''}
            ${parsedBillDetails.customer.email ? `<p>Email: ${parsedBillDetails.customer.email}</p>` : ''}
          </div>
          ` : ''}

          <div class="section card-info">
            <h3>Payment Details</h3>
            <p>Card: ${maskedCard}</p>
            ${cardData?.holderName ? `<p>Cardholder: ${cardData.holderName}</p>` : ''}
            <p>Transaction: ${transactionNumber.slice(-12)}</p>
          </div>

          <table class="items">
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${parsedBillDetails.items.map((item: any) => `
                <tr>
                  <td>${item.name || item.item_name}</td>
                  <td>${item.quantity}</td>
                  <td>₹${item.price.toFixed(2)}</td>
                  <td>₹${(item.price * item.quantity).toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="totals">
            <div class="total-row"><strong>Subtotal: ₹${subtotal.toFixed(2)}</strong></div>
            <div class="total-row"><strong>VAT (10%): ₹${vat.toFixed(2)}</strong></div>
            <div class="total-row"><strong>Grand Total: ₹${parsedBillDetails.totalAmount.toFixed(2)}</strong></div>
            <div class="total-row">Payment Status: APPROVED</div>
          </div>

          <div class="section" style="text-align: center; margin-top: 30px;">
            <p>Thank you for your business!</p>
            <p style="font-size: 12px;">Please retain this receipt for your records</p>
          </div>
        </body>
      </html>
    `;
  };

  const handlePrint = () => {
    const receiptContent = generateReceipt();
    Alert.alert('Print', 'Receipt would be printed now', [
      { text: 'OK', onPress: () => {
        setShowModal(false);
        router.replace('/(tabs)');
      }}
    ]);
  };

  const handleEmail = async () => {
    if (!emailAddress.trim()) {
      Alert.alert('Error', 'Please enter an email address');
      return;
    }

    setIsLoading(true);
    try {
      const emailContent = {
        to: emailAddress,
        subject: 'Receipt - Restaurant Name',
        html: generateReceipt(),
      };

      await api.post('/api/send-email', emailContent);
      Alert.alert('Success', 'Receipt sent to email successfully!', [
        { text: 'OK', onPress: () => {
          setShowModal(false);
          router.replace('/(tabs)');
        }}
      ]);
    } catch (error) {
      console.error('Email error:', error);
      Alert.alert('Error', 'Failed to send email');
    } finally {
      setIsLoading(false);
    }
  };

  const styles = getStyles(theme);

  if (!parsedBillDetails) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  const subtotal = parsedBillDetails.totalAmount * 0.9;
  const vat = parsedBillDetails.totalAmount * 0.1;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Card Payment</Text>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.billCard}>
          <View style={styles.billHeader}>
            <CreditCard size={32} color={theme.colors.primary} />
            <Text style={styles.billTitle}>Payment Summary</Text>
          </View>

          {/* Customer Info */}
          {parsedBillDetails.customer?.name && (
            <View style={styles.customerSection}>
              <Text style={styles.sectionTitle}>Customer Details</Text>
              <Text style={styles.customerText}>Name: {parsedBillDetails.customer.name}</Text>
              {parsedBillDetails.customer.phone && (
                <Text style={styles.customerText}>Phone: {parsedBillDetails.customer.phone}</Text>
              )}
              {parsedBillDetails.customer.email && (
                <Text style={styles.customerText}>Email: {parsedBillDetails.customer.email}</Text>
              )}
            </View>
          )}

          {/* Items */}
          <View style={styles.itemsSection}>
            <Text style={styles.sectionTitle}>Items</Text>
            {parsedBillDetails.items.map((item: any, index: number) => (
              <View key={index} style={styles.itemRow}>
                <View style={styles.itemDetails}>
                  <Text style={styles.itemName}>{item.name || item.item_name}</Text>
                  <Text style={styles.itemQty}>Qty: {item.quantity}</Text>
                </View>
                <Text style={styles.itemPrice}>₹{(item.price * item.quantity).toFixed(2)}</Text>
              </View>
            ))}
          </View>

          {/* Totals */}
          <View style={styles.totalsSection}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal:</Text>
              <Text style={styles.totalValue}>₹{subtotal.toFixed(2)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>VAT (10%):</Text>
              <Text style={styles.totalValue}>₹{vat.toFixed(2)}</Text>
            </View>
            <View style={[styles.totalRow, styles.grandTotalRow]}>
              <Text style={styles.grandTotalLabel}>Grand Total:</Text>
              <Text style={styles.grandTotalValue}>₹{parsedBillDetails.totalAmount.toFixed(2)}</Text>
            </View>
          </View>

          {/* Card Input */}
          <View style={styles.cardSection}>
            <Text style={styles.sectionTitle}>Card Payment</Text>
            
            <TouchableOpacity style={styles.simulateButton} onPress={simulateCardSwipe}>
              <Shuffle size={20} color={theme.colors.primary} />
              <Text style={styles.simulateButtonText}>Simulate Card Swipe (Test)</Text>
            </TouchableOpacity>
            
            <TextInput
              style={styles.cardInput}
              value={transactionNumber}
              onChangeText={setTransactionNumber}
              placeholder="Enter transaction number or swipe card..."
              placeholderTextColor={theme.colors.textSecondary}
              multiline
            />

            {cardData && (
              <View style={styles.cardInfo}>
                <Text style={styles.cardInfoTitle}>Card Detected</Text>
                <Text style={styles.cardInfoText}>
                  Card: ****-****-****-{cardData.cardNumber.slice(-4)}
                </Text>
                {cardData.holderName && (
                  <Text style={styles.cardInfoText}>
                    Holder: {cardData.holderName}
                  </Text>
                )}
              </View>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.confirmButton,
              (!transactionNumber.trim() || isProcessing) && styles.confirmButtonDisabled
            ]}
            onPress={processPayment}
            disabled={!transactionNumber.trim() || isProcessing}
          >
            {isProcessing ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <CreditCard size={20} color="#fff" />
                <Text style={styles.confirmButtonText}>Process Payment</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Receipt Modal */}
      <Modal
        visible={showModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Payment Successful!</Text>
            <Text style={styles.modalText}>
              Total: ₹{parsedBillDetails.totalAmount.toFixed(2)}
            </Text>
            <Text style={styles.modalText}>
              Card: {cardData ? `****-****-****-${cardData.cardNumber.slice(-4)}` : 'Card Payment'}
            </Text>
            <Text style={styles.modalText}>
              Status: APPROVED
            </Text>

            <TextInput
              style={styles.emailInput}
              value={emailAddress}
              onChangeText={setEmailAddress}
              placeholder="Email address for receipt"
              keyboardType="email-address"
              placeholderTextColor={theme.colors.textSecondary}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.emailButton]}
                onPress={handleEmail}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <Mail size={18} color="#fff" />
                    <Text style={styles.modalButtonText}>Email Receipt</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.printButton]}
                onPress={handlePrint}
              >
                <Printer size={18} color="#fff" />
                <Text style={styles.modalButtonText}>Print Receipt</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const getStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 16,
  },
  backButton: {
    padding: 8,
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: theme.colors.textSecondary,
  },
  billCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  billHeader: {
    alignItems: 'center',
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  billTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: 12,
  },
  customerSection: {
    marginBottom: 20,
    padding: 16,
    backgroundColor: theme.colors.background,
    borderRadius: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 12,
  },
  customerText: {
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: 4,
  },
  itemsSection: {
    marginBottom: 20,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 4,
  },
  itemQty: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  totalsSection: {
    marginBottom: 20,
    paddingTop: 16,
    borderTopWidth: 2,
    borderTopColor: theme.colors.border,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  totalLabel: {
    fontSize: 16,
    color: theme.colors.text,
  },
  totalValue: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
  },
  grandTotalRow: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    marginTop: 8,
  },
  grandTotalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  grandTotalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  cardSection: {
    marginBottom: 24,
    padding: 16,
    backgroundColor: theme.colors.background,
    borderRadius: 8,
  },
  simulateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: 8,
    marginBottom: 16,
  },
  simulateButtonText: {
    color: theme.colors.primary,
    fontWeight: '600',
    marginLeft: 8,
  },
  cardInput: {
    borderWidth: 2,
    borderColor: theme.colors.border,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  cardInfo: {
    backgroundColor: theme.colors.primary,
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  cardInfoTitle: {
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  cardInfoText: {
    color: '#fff',
    fontSize: 14,
    marginBottom: 4,
  },
  confirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  confirmButtonDisabled: {
    backgroundColor: theme.colors.disabled,
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: 16,
  },
  modalText: {
    fontSize: 16,
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  emailInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: theme.colors.text,
    backgroundColor: theme.colors.background,
    marginTop: 16,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    flex: 0.48,
  },
  emailButton: {
    backgroundColor: '#2196F3',
  },
  printButton: {
    backgroundColor: '#4CAF50',
  },
  modalButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    marginLeft: 6,
  },
});