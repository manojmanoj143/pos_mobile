import React, { useState, useEffect, useContext } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { UserContext } from '@/contexts/UserContext';
import { ThemeContext } from '@/contexts/ThemeContext';
import { Clock, User } from 'lucide-react-native';

export default function Navbar() {
  const { user } = useContext(UserContext);
  const { theme } = useContext(ThemeContext);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const styles = getStyles(theme);

  return (
    <View style={styles.navbar}>
      <View style={styles.leftSection}>
        <View style={styles.timeContainer}>
          <Clock size={16} color={theme.colors.textSecondary} />
          <Text style={styles.timeText}>
            {currentTime.toLocaleString('en-US', {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>
      </View>

      <View style={styles.centerSection}>
        <Text style={styles.appTitle}>POS System</Text>
      </View>

      <View style={styles.rightSection}>
        <View style={styles.userContainer}>
          <User size={16} color={theme.colors.textSecondary} />
          <Text style={styles.userText} numberOfLines={1}>
            {user?.email || user?.username || 'User'}
          </Text>
        </View>
      </View>
    </View>
  );
}

const getStyles = (theme: any) => StyleSheet.create({
  navbar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    paddingTop: 50,
    paddingBottom: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  leftSection: {
    flex: 1,
  },
  centerSection: {
    flex: 1,
    alignItems: 'center',
  },
  rightSection: {
    flex: 1,
    alignItems: 'flex-end',
  },
  appTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginLeft: 6,
    fontWeight: '500',
  },
  userContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: 120,
  },
  userText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginLeft: 6,
    fontWeight: '500',
  },
});