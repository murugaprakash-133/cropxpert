import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity,
  TextInput,
  Alert 
} from 'react-native';
import { 
  User, 
  MapPin, 
  Globe, 
  CreditCard as Edit, 
  Save, 
  Settings, 
  Phone,
  ArrowLeft
} from 'lucide-react-native';
import { useLanguage } from '@/hooks/useLanguage';
import { StorageService } from '@/services/storage';
import { User as UserType } from '@/types';
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { Colors } from '@/constants/Colors';

export default function ProfileScreen() {
  const { t, language, changeLanguage } = useLanguage();
  const [user, setUser] = useState<UserType | null>(null);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    farmSize: '',
    crops: '',
    soilType: '',
    address: '',
  });

  const router = useRouter();

  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      const userData = await StorageService.getUser();
      if (userData) {
        setUser(userData);
        setFormData({
          name: userData.name,
          phone: userData.phone,
          farmSize: userData.farmDetails.size.toString(),
          crops: userData.farmDetails.crops.join(', '),
          soilType: userData.farmDetails.soilType,
          address: userData.location.address,
        });
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  const handleSave = async () => {
    try {
      if (!user) return;

      const updatedUser: UserType = {
        ...user,
        name: formData.name,
        phone: formData.phone,
        location: {
          ...user.location,
          address: formData.address,
        },
        farmDetails: {
          size: parseFloat(formData.farmSize) || 0,
          crops: formData.crops.split(',').map(crop => c.trim()).filter(Boolean),
          soilType: formData.soilType,
        },
      };

      await StorageService.saveUser(updatedUser);
      setUser(updatedUser);
      setEditing(false);
      Alert.alert(t('success'), 'Profile updated successfully');
    } catch (error) {
      Alert.alert(t('error'), 'Failed to update profile');
    }
  };

  const handleLanguageChange = () => {
    const newLanguage = language === 'en' ? 'pa' : 'en';
    changeLanguage(newLanguage);
    Alert.alert('Language Changed', `Language switched to ${newLanguage === 'en' ? 'English' : 'ਪੰਜਾਬੀ'}`);
  };

  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to log out?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Logout", 
          style: "destructive",
          onPress: async () => {
            await AsyncStorage.removeItem("isLoggedIn");
            router.replace("/welcome");
          }
        }
      ]
    );
  };

  if (!user) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={{ color: "#bbb" }}>{t('loading')}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        {/* Back button and title */}
        <View style={styles.backContainer}>
          <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 8 }}>
  <ArrowLeft size={24} color="white" />
</TouchableOpacity>

          <Text style={styles.headerTitle}>{t('profile')}</Text>
        </View>

        {/* Profile info */}
        <View style={styles.profileInfo}>
          <View style={styles.avatar}>
            <User size={32} color="white" />
          </View>
          <Text style={styles.userName}>{user.name}</Text>
          <Text style={styles.userRole}>Farmer</Text>
        </View>

        {/* Edit / Save button */}
        <TouchableOpacity 
          style={styles.editButton}
          onPress={() => editing ? handleSave() : setEditing(true)}
        >
          {editing ? (
            <Save size={20} color="white" />
          ) : (
            <Edit size={20} color="white" />
          )}
          <Text style={styles.editButtonText}>
            {editing ? t('save') : 'Edit'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Personal Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Personal Information</Text>
        <View style={styles.infoRow}>
          <User size={20} color="#aaa" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Name</Text>
            {editing ? (
              <TextInput
                style={styles.input}
                value={formData.name}
                onChangeText={(value) => setFormData({...formData, name: value})}
              />
            ) : (
              <Text style={styles.infoValue}>{user.name}</Text>
            )}
          </View>
        </View>

        <View style={styles.infoRow}>
          <Phone size={20} color="#aaa" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Phone</Text>
            {editing ? (
              <TextInput
                style={styles.input}
                value={formData.phone}
                onChangeText={(value) => setFormData({...formData, phone: value})}
                keyboardType="phone-pad"
              />
            ) : (
              <Text style={styles.infoValue}>{user.phone}</Text>
            )}
          </View>
        </View>

        <View style={styles.infoRow}>
          <MapPin size={20} color="#aaa" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>{t('location')}</Text>
            {editing ? (
              <TextInput
                style={styles.input}
                value={formData.address}
                onChangeText={(value) => setFormData({...formData, address: value})}
              />
            ) : (
              <Text style={styles.infoValue}>{user.location.address}</Text>
            )}
          </View>
        </View>
      </View>

      {/* Farm Details */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('farmDetails')}</Text>
        <View style={styles.infoRow}>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>{t('farmSize')} (acres)</Text>
            {editing ? (
              <TextInput
                style={styles.input}
                value={formData.farmSize}
                onChangeText={(value) => setFormData({...formData, farmSize: value})}
                keyboardType="numeric"
              />
            ) : (
              <Text style={styles.infoValue}>{user.farmDetails.size} acres</Text>
            )}
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>{t('crops')}</Text>
            {editing ? (
              <TextInput
                style={styles.input}
                value={formData.crops}
                onChangeText={(value) => setFormData({...formData, crops: value})}
                placeholder="e.g., Wheat, Rice, Cotton"
                placeholderTextColor="#666"
              />
            ) : (
              <Text style={styles.infoValue}>{user.farmDetails.crops.join(', ')}</Text>
            )}
          </View>
        </View>

        <View style={styles.infoRow}>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>{t('soilType')}</Text>
            {editing ? (
              <TextInput
                style={styles.input}
                value={formData.soilType}
                onChangeText={(value) => setFormData({...formData, soilType: value})}
                placeholder="e.g., Loamy, Clay, Sandy"
                placeholderTextColor="#666"
              />
            ) : (
              <Text style={styles.infoValue}>{user.farmDetails.soilType}</Text>
            )}
          </View>
        </View>
      </View>

      {/* Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Settings</Text>
        <TouchableOpacity style={styles.settingRow} onPress={handleLanguageChange}>
          <Globe size={20} color="#aaa" />
          <View style={styles.settingContent}>
            <Text style={styles.settingLabel}>{t('language')}</Text>
            <Text style={styles.settingValue}>
              {language === 'en' ? 'English' : 'ਪੰਜਾਬੀ'}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.settingRow}>
          <Settings size={20} color="#aaa" />
          <View style={styles.settingContent}>
            <Text style={styles.settingLabel}>App Settings</Text>
            <Text style={styles.settingValue}>Notifications, Privacy</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>

      <View style={styles.footer}>
        <Text style={styles.footerText}>🌱 Smart Crop Advisory v1.0.0</Text>
        <Text style={styles.footerText}>Empowering farmers with AI</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: Colors.primary,
    paddingTop: 20,
    paddingBottom: 16,
    alignItems: 'center',
    position: 'relative',
  },
  backContainer: {
    position: 'absolute',
    left: 16,
    top: 50,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  profileInfo: {
    alignItems: 'center',
    marginBottom: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'black',
    marginBottom: 4,
  },
  userRole: {
    fontSize: 16,
    color: '#aaa',
  },
  editButton: {
    position: 'absolute',
    top: 50,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#333',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  editButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
  },
  section: {
    backgroundColor: "#1E1E1E",
    margin: 16,
    borderRadius: 12,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    gap: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 14,
    color: '#aaa',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 6,
    padding: 8,
    fontSize: 16,
    color: '#fff',
    backgroundColor: '#222',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  settingContent: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settingLabel: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '500',
  },
  settingValue: {
    fontSize: 14,
    color: '#aaa',
  },
  logoutButton: {
    backgroundColor: "#E53935",
    paddingVertical: 14,
    marginHorizontal: 16,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 20,
  },
  logoutText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  footer: {
    alignItems: 'center',
    padding: 24,
  },
  footerText: {
    fontSize: 12,
    color: '#777',
    marginBottom: 4,
  },
});
