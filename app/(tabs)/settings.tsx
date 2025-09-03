// settings.tsx
import React, { useContext } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from 'react-native';
import { UserContext } from '@/contexts/UserContext';
import { ThemeContext } from '@/contexts/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { 
  Settings as SettingsIcon, 
  User, 
  Palette, 
  LogOut, 
  Sun, 
  Moon,
  Leaf,
  Sunset
} from 'lucide-react-native';
import Navbar from '@/components/Navbar';

export default function SettingsScreen() {
  const { user, setUser } = useContext(UserContext);
  const { theme, setTheme, themes } = useContext(ThemeContext);
  const router = useRouter();

  const handleThemeChange = (themeName: string) => {
    setTheme(themeName);
    Alert.alert('Theme Updated', `Switched to ${themeName} theme`);
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.multiRemove(['user', 'username']);
              setUser(null);
              router.replace('/login');
            } catch (error) {
              console.error('Error during logout:', error);
            }
          },
        },
      ]
    );
  };

  const getThemeIcon = (themeName: string) => {
    switch (themeName) {
      case 'light':
        return <Sun size={24} color={theme.colors.primary} />;
      case 'dark':
        return <Moon size={24} color={theme.colors.primary} />;
      case 'nature':
        return <Leaf size={24} color={theme.colors.primary} />;
      case 'sunset':
        return <Sunset size={24} color={theme.colors.primary} />;
      default:
        return <Sun size={24} color={theme.colors.primary} />;
    }
  };

  const styles = getStyles(theme);

  return (
    <View style={styles.container}>
      <Navbar />
      
      <ScrollView style={styles.content}>
        <View style={styles.header}>
          <SettingsIcon size={32} color={theme.colors.primary} />
          <Text style={styles.title}>Settings</Text>
          <Text style={styles.subtitle}>Customize your app experience</Text>
        </View>

        {/* User Info Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <User size={20} color={theme.colors.text} />
            <Text style={styles.sectionTitle}>User Information</Text>
          </View>
          
          <View style={styles.userCard}>
            <View style={styles.userAvatar}>
              <User size={32} color={theme.colors.primary} />
            </View>
            <View style={styles.userInfo}>
              <Text style={styles.userName}>
                {user?.email || user?.username || 'Unknown User'}
              </Text>
              <Text style={styles.userRole}>
                Role: {user?.role || 'User'}
              </Text>
              {user?.company && (
                <Text style={styles.userCompany}>
                  Company: {user.company}
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* Theme Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Palette size={20} color={theme.colors.text} />
            <Text style={styles.sectionTitle}>Theme</Text>
          </View>
          
          <View style={styles.themeGrid}>
            {Object.keys(themes).map((themeName) => (
              <TouchableOpacity
                key={themeName}
                style={[
                  styles.themeCard,
                  theme.name === themeName && styles.themeCardActive,
                ]}
                onPress={() => handleThemeChange(themeName)}
              >
                {getThemeIcon(themeName)}
                <Text style={styles.themeName}>
                  {themeName.charAt(0).toUpperCase() + themeName.slice(1)}
                </Text>
                {theme.name === themeName && (
                  <View style={styles.activeIndicator} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Actions Section */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <LogOut size={20} color="#fff" />
            <Text style={styles.logoutButtonText}>Logout</Text>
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
  section: {
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginLeft: 12,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: theme.colors.background,
    borderRadius: 8,
  },
  userAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: `${theme.colors.primary}20`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 4,
  },
  userRole: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: 2,
  },
  userCompany: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  themeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  themeCard: {
    width: '48%',
    padding: 16,
    backgroundColor: theme.colors.background,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: 'center',
    marginBottom: 12,
    position: 'relative',
  },
  themeCardActive: {
    borderColor: theme.colors.primary,
    backgroundColor: `${theme.colors.primary}10`,
  },
  themeName: {
    fontSize: 14,
    color: theme.colors.text,
    marginTop: 8,
    fontWeight: '600',
  },
  activeIndicator: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: theme.colors.primary,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ff4757',
    paddingVertical: 16,
    borderRadius: 8,
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
});