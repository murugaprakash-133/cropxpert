import { Plus } from 'lucide-react-native';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

interface AddCropFormProps {
  onAddCrop: (name: string, sowingDate: string, harvestDate: string) => void;
}

export const AddCropForm: React.FC<AddCropFormProps> = ({ onAddCrop }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [name, setName] = useState('');
  const [sowingDate, setSowingDate] = useState('');
  const [harvestDate, setHarvestDate] = useState('');

  const handleSubmit = () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a crop name');
      return;
    }

    if (!sowingDate || !harvestDate) {
      Alert.alert('Error', 'Please enter both sowing and harvest dates');
      return;
    }

    const sowing = new Date(sowingDate);
    const harvest = new Date(harvestDate);

    if (harvest <= sowing) {
      Alert.alert('Error', 'Harvest date must be after sowing date');
      return;
    }

    onAddCrop(name.trim(), sowing.toISOString(), harvest.toISOString());
    
    // Reset form
    setName('');
    setSowingDate('');
    setHarvestDate('');
    setIsExpanded(false);
  };

  const formatDateForInput = (date: Date) => {
    return date.toISOString().split('T')[0];
  };

  const handleDateChange = (value: string, setter: (date: string) => void) => {
    // Simple date validation for YYYY-MM-DD format
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      setter(value);
    } else {
      setter(value); // Allow partial input
    }
  };

  if (!isExpanded) {
    return (
      <TouchableOpacity onPress={() => setIsExpanded(true)} style={styles.addButton}>
        <Plus size={20} color="#FFFFFF" />
        <Text style={styles.addButtonText}>Add New Crop</Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.formContainer}>
      <Text style={styles.formTitle}>Add New Crop</Text>
      
      <View style={styles.inputGroup}>
        <Text style={styles.label}>Crop Name</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="e.g. Wheat, Corn, Tomatoes"
          placeholderTextColor="#666666"
          autoCapitalize="words"
        />
      </View>

      <View style={styles.dateRow}>
        <View style={styles.dateInput}>
          <Text style={styles.label}>Sowing Date</Text>
          <TextInput
            style={styles.input}
            value={sowingDate}
            onChangeText={(value) => handleDateChange(value, setSowingDate)}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#666666"
          />
        </View>
        
        <View style={styles.dateInput}>
          <Text style={styles.label}>Harvest Date</Text>
          <TextInput
            style={styles.input}
            value={harvestDate}
            onChangeText={(value) => handleDateChange(value, setHarvestDate)}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#666666"
          />
        </View>
      </View>

      <View style={styles.buttonRow}>
        <TouchableOpacity 
          onPress={() => setIsExpanded(false)} 
          style={[styles.button, styles.cancelButton]}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
        
        <TouchableOpacity onPress={handleSubmit} style={[styles.button, styles.submitButton]}>
          <Text style={styles.submitButtonText}>Add Crop</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4CAF50',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  formContainer: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    color: '#CCCCCC',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#2A2A2A',
    borderRadius: 8,
    padding: 12,
    color: '#FFFFFF',
    fontSize: 16,
  },
  dateRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  dateInput: {
    flex: 1,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#2A2A2A',
  },
  cancelButtonText: {
    color: '#CCCCCC',
    fontSize: 16,
    fontWeight: '500',
  },
  submitButton: {
    backgroundColor: '#4CAF50',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});