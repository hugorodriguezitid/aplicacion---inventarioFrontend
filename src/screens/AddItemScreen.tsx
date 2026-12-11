import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity
} from 'react-native';

const API_BASE_URL = 'http://172.16.103.89:3000/api';

interface AddItemScreenProps {
  onItemCreated?: () => void;
  onCancel?: () => void;
}

export default function AddItemScreen({ onItemCreated, onCancel }: AddItemScreenProps) {
  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] = useState('');
  const [unidad, setUnidad] = useState('pz');
  const [stockActual, setStockActual] = useState('0');
  const [stockMinimo, setStockMinimo] = useState('0');
  const [ubicacion, setUbicacion] = useState('');
  const [guardando, setGuardando] = useState(false);

  const handleGuardar = async () => {
    if (!codigo.trim() || !nombre.trim() || !categoria.trim() || !unidad.trim()) {
      Alert.alert('Campos obligatorios', 'Completa código, nombre, categoría y unidad.');
      return;
    }

    setGuardando(true);
    try {
      const payload = {
        codigo: codigo.trim(),
        nombre: nombre.trim(),
        categoria: categoria.trim(),
        unidad: unidad.trim(),
        stock_actual: Number(stockActual) || 0,
        stock_minimo: Number(stockMinimo) || 0,
        ubicacion: ubicacion.trim() ? ubicacion.trim() : null,
      };

      const res = await fetch(`${API_BASE_URL}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        Alert.alert('Error al guardar', data.error || `Código HTTP ${res.status}`);
        return;
      }

      Alert.alert('Listo', `Ítem "${data.nombre}" creado correctamente.`);
      setCodigo('');
      setNombre('');
      setCategoria('');
      setUnidad('pz');
      setStockActual('0');
      setStockMinimo('0');
      setUbicacion('');

      if (onItemCreated) {
        onItemCreated();
      }
    } catch (error) {
      Alert.alert('Error de red', 'No se pudo conectar con http://192.168.100.51:3000/api.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Nuevo ítem de inventario</Text>

      <Text style={styles.label}>Código *</Text>
      <TextInput
        style={styles.input}
        placeholder="Ej. INV-003"
        value={codigo}
        onChangeText={setCodigo}
        autoCapitalize="characters"
      />

      <Text style={styles.label}>Nombre *</Text>
      <TextInput
        style={styles.input}
        placeholder="Ej. Cautín de precisión"
        value={nombre}
        onChangeText={setNombre}
      />

      <Text style={styles.label}>Categoría *</Text>
      <TextInput
        style={styles.input}
        placeholder="Ej. Herramientas"
        value={categoria}
        onChangeText={setCategoria}
      />

      <Text style={styles.label}>Unidad *</Text>
      <TextInput
        style={styles.input}
        placeholder="Ej. pz, m, caja"
        value={unidad}
        onChangeText={setUnidad}
      />

      <Text style={styles.label}>Stock actual</Text>
      <TextInput
        style={styles.input}
        placeholder="0"
        value={stockActual}
        onChangeText={setStockActual}
        keyboardType="numeric"
      />

      <Text style={styles.label}>Stock mínimo</Text>
      <TextInput
        style={styles.input}
        placeholder="0"
        value={stockMinimo}
        onChangeText={setStockMinimo}
        keyboardType="numeric"
      />

      <Text style={styles.label}>Ubicación</Text>
      <TextInput
        style={styles.input}
        placeholder="Ej. Anaquel A2"
        value={ubicacion}
        onChangeText={setUbicacion}
      />

      <TouchableOpacity
        style={[styles.button, guardando && styles.buttonDisabled]}
        onPress={handleGuardar}
        disabled={guardando}
      >
        {guardando ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Guardar ítem</Text>
        )}
      </TouchableOpacity>

      {onCancel && (
        <TouchableOpacity style={styles.cancelButton} onPress={onCancel} disabled={guardando}>
          <Text style={styles.cancelText}>Cancelar</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 10 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 8 },
  label: { fontSize: 14, fontWeight: '600' },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  button: {
    backgroundColor: '#1d4ed8',
    paddingVertical: 13,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  cancelButton: { paddingVertical: 10, alignItems: 'center' },
  cancelText: { color: '#555', fontSize: 15 },
});