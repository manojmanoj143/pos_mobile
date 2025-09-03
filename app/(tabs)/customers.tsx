import React, { useState, useContext, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { UserContext } from '@/contexts/UserContext';
import { ThemeContext } from '@/contexts/ThemeContext';
import { api } from '@/services/api';
import { Users, Search, Plus, User, Phone, Mail, MapPin } from 'lucide-react-native';
import Navbar from '@/components/Navbar';

export default function CustomersScreen() {
  const { user } = useContext(UserContext);
  const { theme } = useContext(ThemeContext);
  const [customers, setCustomers] = useState<any[]>([]);
  const [filteredCustomers, setFilteredCustomers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchCustomers();
  }, []);

  useEffect(() => {
    filterCustomers();
  }, [customers, searchQuery]);

  const fetchCustomers = async () => {
    try {
      setIsLoading(true);
      const response = await api.get('/api/customers');
      setCustomers(response.data || []);
    } catch (error) {
      console.error('Error fetching customers:', error);
      Alert.alert('Error', 'Failed to load customers');
    } finally {
      setIsLoading(false);
    }
  };

  const filterCustomers = () => {
    if (!searchQuery.trim()) {
      setFilteredCustomers(customers);
      return;
    }

    const filtered = customers.filter(customer =>
      customer.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.phone_number?.includes(searchQuery) ||
      customer.email?.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setFilteredCustomers(filtered);
  };

  const styles = getStyles(theme);

  return (
    <View style={styles.container}>
      <Navbar />
      
      <View style={styles.content}>
        <View style={styles.header}>
          <Users size={32} color={theme.colors.primary} />
          <Text style={styles.title}>Customers</Text>
          <Text style={styles.subtitle}>Manage customer information</Text>
        </View>

        <View style={styles.searchSection}>
          <View style={styles.searchContainer}>
            <Search size={20} color="#666" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search customers..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor="#666"
            />
          </View>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text style={styles.loadingText}>Loading customers...</Text>
          </View>
        ) : (
          <ScrollView style={styles.customersList}>
            {filteredCustomers.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Users size={64} color={theme.colors.textSecondary} />
                <Text style={styles.emptyText}>
                  {searchQuery ? 'No customers found' : 'No customers yet'}
                </Text>
                <Text style={styles.emptySubtext}>
                  {searchQuery 
                    ? 'Try adjusting your search terms'
                    : 'Customers will appear here once added'
                  }
                </Text>
              </View>
            ) : (
              filteredCustomers.map((customer, index) => (
                <View key={customer._id || index} style={styles.customerCard}>
                  <View style={styles.customerHeader}>
                    <View style={styles.customerAvatar}>
                      <User size={24} color={theme.colors.primary} />
                    </View>
                    <View style={styles.customerInfo}>
                      <Text style={styles.customerName}>
                        {customer.customer_name || 'Unknown Customer'}
                      </Text>
                      <Text style={styles.customerDate}>
                        Added: {new Date(customer.creation || Date.now()).toLocaleDateString()}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.customerDetails}>
                    {customer.phone_number && (
                      <View style={styles.detailRow}>
                        <Phone size={16} color={theme.colors.textSecondary} />
                        <Text style={styles.detailText}>{customer.phone_number}</Text>
                      </View>
                    )}
                    
                    {customer.email && (
                      <View style={styles.detailRow}>
                        <Mail size={16} color={theme.colors.textSecondary} />
                        <Text style={styles.detailText}>{customer.email}</Text>
                      </View>
                    )}
                    
                    {customer.address && (
                      <View style={styles.detailRow}>
                        <MapPin size={16} color={theme.colors.textSecondary} />
                        <Text style={styles.detailText} numberOfLines={2}>
                          {customer.address}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        )}
      </View>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: theme.colors.textSecondary,
  },
  customersList: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.textSecondary,
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
  },
  customerCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  customerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  customerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: `${theme.colors.primary}20`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 4,
  },
  customerDate: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  customerDetails: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailText: {
    fontSize: 14,
    color: theme.colors.text,
    marginLeft: 12,
    flex: 1,
  },
});