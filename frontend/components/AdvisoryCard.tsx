import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { TriangleAlert as AlertTriangle, Droplets, Bug, Sprout } from 'lucide-react-native';
import { Advisory } from '@/types';

interface AdvisoryCardProps {
  advisory: Advisory;
  theme: 'light' | 'dark';
  onPress?: () => void;
}

// Define a simple theme object
const themes = {
  dark: {
    surface: '#1E1E1E',
    textPrimary: '#FFFFFF',
    textSecondary: '#CCCCCC',
    warning: '#FFC107',
    error: '#FF5252',
    success: '#4CAF50',
  },
  light: {
    surface: '#FFFFFF',
    textPrimary: '#000000',
    textSecondary: '#666666',
    warning: '#FFC107',
    error: '#FF5252',
    success: '#4CAF50',
  },
};

export function AdvisoryCard({ advisory, theme = 'dark', onPress }: AdvisoryCardProps) {
  const colors = themes[theme];

  const getIcon = (category: string) => {
    switch (category) {
      case 'weather':
        return <AlertTriangle size={24} color={colors.warning} />;
      case 'irrigation':
        return <Droplets size={24} color={colors.success} />;
      case 'pest':
        return <Bug size={24} color={colors.error} />;
      case 'fertilizer':
      case 'harvest':
        return <Sprout size={24} color={colors.success} />;
      default:
        return <AlertTriangle size={24} color={colors.textSecondary} />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return colors.error;
      case 'medium': return colors.warning;
      case 'low': return colors.success;
      default: return colors.textSecondary;
    }
  };

  return (
    <TouchableOpacity style={[styles.container, { backgroundColor: colors.surface }]} onPress={onPress}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>{getIcon(advisory.category)}</View>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{advisory.title}</Text>
          <View style={styles.metadata}>
            <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(advisory.priority) }]}>
              <Text style={styles.priorityText}>{advisory.priority.toUpperCase()}</Text>
            </View>
            <Text style={[styles.date, { color: colors.textSecondary }]}>
              {new Date(advisory.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </View>
      </View>
      <Text style={[styles.content, { color: colors.textSecondary }]} numberOfLines={3}>
        {advisory.content}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  iconContainer: { marginRight: 12, marginTop: 2 },
  headerText: { flex: 1 },
  title: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  metadata: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  priorityBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  priorityText: { fontSize: 10, fontWeight: 'bold', color: 'white' },
  date: { fontSize: 12 },
  content: { fontSize: 14, lineHeight: 20 },
});
