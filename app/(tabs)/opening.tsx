import React, { useState, useContext, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { UserContext } from '@/contexts/UserContext';
import { ThemeContext } from '@/contexts/ThemeContext';
import { api } from '@/services/api';
import { useRouter } from 'expo-router';
import { Plus, Trash2, DollarSign } from 'lucide-react-native';
import Navbar from '@/components/Navbar';
import { Picker } from '@react-native-picker/picker';

interface BalanceDetail {
  mode_of_payment: string;
  opening_amount: string;
}

export default function OpeningEntryWithNavbar() {
  const { user } = useContext(UserContext);
  const { theme } = useContext(ThemeContext);
  const router = useRouter();

  const [periodStartDate, setPeriodStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [postingDate, setPostingDate] = useState(new Date().toISOString().split('T')[0]);
  const [company, setCompany] = useState('');
  const [username, setUsername] = useState('');
  const [balanceDetails, setBalanceDetails] = useState<BalanceDetail[]>([
    { mode_of_payment: 'Cash', opening_amount: '' }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{[key: string]: string}>({});

  useEffect(() => {
    if (user) {
      setUsername(user.email || user.username || '');
      setCompany(user.company || 'Main Company');
    }
  }, [user]);

  const paymentModes = ['Cash', 'Credit Card', 'UPI'];

  const addBalanceDetail = () => {
    setBalanceDetails([...balanceDetails, { mode_of_payment: 'Cash', opening_amount: '' }]);
  };

  const removeBalanceDetail = (index: number) => {
    if (balanceDetails.length > 1) {
      const newDetails = balanceDetails.filter((_, i) => i !== index);
      setBalanceDetails(newDetails);
    }
  };

  const updateBalanceDetail = (index: number, field: keyof BalanceDetail, value: string) => {
    const newDetails = [...balanceDetails];
    newDetails[index][field] = value;
    setBalanceDetails(newDetails);
  };

  const getTotalAmount = () => {
    return balanceDetails.reduce((total, detail) => {
      return total + (parseFloat(detail.opening_amount) || 0);
    }, 0);
  };

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};
    
    if (!periodStartDate) newErrors.periodStartDate = 'Period start date is required';
    if (!postingDate) newErrors.postingDate = 'Posting date is required';
    if (!company) newErrors.company = 'Company is required';
    if (!username) newErrors.username = 'User is required';
    
    const hasValidBalance = balanceDetails.some(detail => 
      detail.opening_amount && parseFloat(detail.opening_amount) > 0
    );
    
    if (!hasValidBalance) {
      newErrors.balanceDetails = 'At least one balance detail with amount > 0 is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    
    setIsLoading(true);
    
    try {
      const payload = {
        period_start_date: periodStartDate,
        posting_date: postingDate,
        company: company,
        user: username,
        balance_details: balanceDetails.map(detail => ({
          mode_of_payment: detail.mode_of_payment,
          opening_amount: parseFloat(detail.opening_amount) || 0
        })),
        status: 'Draft',
        docstatus: 0
      };

      const response = await api.post('/api/create_opening_entry', payload);
      
      if (response.data.message?.status === 'success') {
        Alert.alert(
          'Success',
          `Opening entry created successfully!\nEntry Name: ${response.data.message.opening_entry_name}`,
          [
            {
              text: 'OK',
              onPress: () => router.replace('/(tabs)')
            }
          ]
        );
      }
    } catch (error: any) {
      console.error('Opening entry error:', error);
      Alert.alert('Error', error.response?.data?.message || 'Failed to create opening entry');
    } finally {
      setIsLoading(false);
    }
  };

  const styles = getStyles(theme);

  if (!user) {
    router.replace('/login');
    return null;
  }

  return (
    <View style={styles.container}>
      <Navbar />
      
      <ScrollView style={styles.content}>
        <View style={styles.header}>
          <DollarSign size={32} color={theme.colors.primary} />
          <Text style={styles.title}>Opening Entry</Text>
          <Text style={styles.subtitle}>Set your daily opening balance</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Period Start Date</Text>
            <TextInput
              style={[styles.input, errors.periodStartDate && styles.inputError]}
              value={periodStartDate}
              onChangeText={setPeriodStartDate}
              placeholder="YYYY-MM-DD"
            />
            {errors.periodStartDate && <Text style={styles.errorText}>{errors.periodStartDate}</Text>}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Posting Date</Text>
            <TextInput
              style={[styles.input, errors.postingDate && styles.inputError]}
              value={postingDate}
              onChangeText={setPostingDate}
              placeholder="YYYY-MM-DD"
            />
            {errors.postingDate && <Text style={styles.errorText}>{errors.postingDate}</Text>}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Company</Text>
            <TextInput
              style={[styles.input, styles.inputDisabled]}
              value={company}
              editable={false}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>User</Text>
            <TextInput
              style={[styles.input, styles.inputDisabled]}
              value={username}
              editable={false}
            />
          </View>

          <View style={styles.balanceSection}>
            <View style={styles.balanceSectionHeader}>
              <Text style={styles.sectionTitle}>Balance Details</Text>
              <TouchableOpacity style={styles.addButton} onPress={addBalanceDetail}>
                <Plus size={20} color="#fff" />
                <Text style={styles.addButtonText}>Add</Text>
              </TouchableOpacity>
            </View>

            {balanceDetails.map((detail, index) => (
              <View key={index} style={styles.balanceRow}>
                <View style={styles.balanceInputGroup}>
                  <Text style={styles.label}>Payment Mode</Text>
                  <View style={styles.pickerContainer}>
                    <Picker
                      selectedValue={detail.mode_of_payment}
                      onValueChange={(value) => updateBalanceDetail(index, 'mode_of_payment', value)}
                      style={styles.picker}
                    >
                      {paymentModes.map((mode) => (
                        <Picker.Item key={mode} label={mode} value={mode} />
                      ))}
                    </Picker>
                  </View>
                </View>

                <View style={styles.balanceInputGroup}>
                  <Text style={styles.label}>Opening Amount</Text>
                  <TextInput
                    style={styles.input}
                    value={detail.opening_amount}
                    onChangeText={(value) => updateBalanceDetail(index, 'opening_amount', value)}
                    placeholder="0.00"
                    keyboardType="numeric"
                  />
                </View>

                {balanceDetails.length > 1 && (
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => removeBalanceDetail(index)}
                  >
                    <Trash2 size={20} color="#ff4757" />
                  </TouchableOpacity>
                )}
              </View>
            ))}

            {errors.balanceDetails && (
              <Text style={styles.errorText}>{errors.balanceDetails}</Text>
            )}

            <View style={styles.totalSection}>
              <Text style={styles.totalText}>
                Total Opening Amount: ₹{getTotalAmount().toFixed(2)}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.submitButtonText}>Submit Opening Entry</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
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
  header: {
    alignItems: 'center',
    marginBottom: 32,
    paddingVertical: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  form: {
    backgroundColor: theme.colors.surface,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 8,
  },
  input: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: theme.colors.text,
  },
  inputDisabled: {
    backgroundColor: theme.colors.disabled,
    color: theme.colors.textSecondary,
  },
  inputError: {
    borderColor: '#ff4757',
  },
  errorText: {
    color: '#ff4757',
    fontSize: 12,
    marginTop: 4,
  },
  balanceSection: {
    marginTop: 20,
  },
  balanceSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 4,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 16,
    padding: 16,
    backgroundColor: theme.colors.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  balanceInputGroup: {
    flex: 1,
    marginRight: 12,
  },
  pickerContainer: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
  },
  picker: {
    height: 50,
    color: theme.colors.text,
  },
  removeButton: {
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  totalSection: {
    backgroundColor: theme.colors.primary,
    padding: 16,
    borderRadius: 8,
    marginTop: 16,
  },
  totalText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  submitButton: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 32,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  submitButtonDisabled: {
    backgroundColor: theme.colors.disabled,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});