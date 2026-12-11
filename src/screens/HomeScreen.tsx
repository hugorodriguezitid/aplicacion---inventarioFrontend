import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { api } from '../api/api';
import {
  EstadoReporte,
  ItemInventario,
  ReporteOperativo,
  SeveridadReporte,
} from '../types/models';
import AddItemScreen from './AddItemScreen';

const USUARIO_ACTIVO_ID = 2;

export default function HomeScreen() {
  const [tab, setTab] = useState<'inventario' | 'reportes'>('inventario');
  const [items, setItems] = useState<ItemInventario[]>([]);
  const [reportes, setReportes] = useState<ReporteOperativo[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [soloBajoStock, setSoloBajoStock] = useState(false);
  const [cantidadMov, setCantidadMov] = useState('1');
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);

  const [tituloReporte, setTituloReporte] = useState('');
  const [descReporte, setDescReporte] = useState('');
  const [severidad, setSeveridad] = useState<SeveridadReporte>('media');
  const [itemSeleccionadoId, setItemSeleccionadoId] = useState<number | null>(null);

  const cargarInventario = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getItems({ q: busqueda, bajoStock: soloBajoStock });
      setItems(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo cargar el inventario';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  }, [busqueda, soloBajoStock]);

  const cargarReportes = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getReportes();
      setReportes(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudieron cargar los reportes';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'inventario') {
      cargarInventario();
    } else {
      cargarReportes();
    }
  }, [tab, cargarInventario, cargarReportes]);

  const registrarMovimiento = async (
    item: ItemInventario,
    tipo: 'entrada' | 'salida'
  ) => {
    const cantNum = Number(cantidadMov);
    if (!Number.isInteger(cantNum) || cantNum <= 0) {
      Alert.alert('Cantidad inválida', 'Ingresa un número entero mayor a 0.');
      return;
    }

    try {
      const res = await api.crearMovimiento({
        item_id: item.id,
        usuario_id: USUARIO_ACTIVO_ID,
        tipo,
        cantidad: cantNum,
        motivo:
          tipo === 'entrada'
            ? `Entrada (${cantNum}) desde app`
            : `Salida (${cantNum}) desde app`,
      });
      await cargarInventario();
      Alert.alert(
        'Movimiento guardado',
        `${item.nombre}: ${res.stock.anterior} → ${res.stock.actual} ${item.unidad}`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al registrar movimiento';
      Alert.alert('No se pudo actualizar', msg);
    }
  };

  const guardarReporte = async () => {
    if (!tituloReporte.trim() || !descReporte.trim()) {
      Alert.alert('Campos requeridos', 'Escribe un título y una descripción.');
      return;
    }

    try {
      await api.crearReporte({
        item_id: itemSeleccionadoId,
        usuario_id: USUARIO_ACTIVO_ID,
        titulo: tituloReporte.trim(),
        descripcion: descReporte.trim(),
        severidad,
      });
      setTituloReporte('');
      setDescReporte('');
      setItemSeleccionadoId(null);
      await cargarReportes();
      Alert.alert('Listo', 'Reporte operativo guardado.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo guardar el reporte';
      Alert.alert('Error', msg);
    }
  };

  const cambiarEstado = async (reporteId: number, nuevoEstado: EstadoReporte) => {
    try {
      await api.actualizarEstadoReporte(reporteId, nuevoEstado);
      await cargarReportes();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo cambiar el estado';
      Alert.alert('Error', msg);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topHeaderRow}>
        <Text style={styles.header}>Control Operativo</Text>
        <TouchableOpacity
          style={styles.btnNuevoItem}
          onPress={() => setModalVisible(true)}
        >
          <Text style={styles.btnText}>+ Nuevo ítem</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabsRow}>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'inventario' && styles.tabActiva]}
          onPress={() => setTab('inventario')}
        >
          <Text style={[styles.tabText, tab === 'inventario' && styles.tabTextActiva]}>
            Inventario
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, tab === 'reportes' && styles.tabActiva]}
          onPress={() => setTab('reportes')}
        >
          <Text style={[styles.tabText, tab === 'reportes' && styles.tabTextActiva]}>
            Reportes
          </Text>
        </TouchableOpacity>
      </View>

      {tab === 'inventario' ? (
        <>
          <TextInput
            style={styles.input}
            placeholder="Buscar por código, nombre o categoría..."
            value={busqueda}
            onChangeText={setBusqueda}
          />

          <View style={styles.controlsRow}>
            <TouchableOpacity
              style={[styles.filterBtn, soloBajoStock && styles.filterBtnActivo]}
              onPress={() => setSoloBajoStock((prev) => !prev)}
            >
              <Text style={styles.filterText}>
                {soloBajoStock ? 'Mostrando: Bajo stock' : 'Filtrar: Solo bajo stock'}
              </Text>
            </TouchableOpacity>

            <View style={styles.qtyBox}>
              <Text style={styles.qtyLabel}>Cant:</Text>
              <TextInput
                style={styles.qtyInput}
                keyboardType="numeric"
                value={cantidadMov}
                onChangeText={setCantidadMov}
              />
            </View>
          </View>

          {loading && items.length === 0 ? (
            <ActivityIndicator size="large" style={styles.loader} />
          ) : (
            <FlatList
              data={items}
              keyExtractor={(item) => String(item.id)}
              refreshControl={
                <RefreshControl refreshing={loading} onRefresh={cargarInventario} />
              }
              renderItem={({ item }) => {
                const bajo = item.stock_actual <= item.stock_minimo;
                return (
                  <View style={[styles.card, bajo && styles.cardAlerta]}>
                    <View style={styles.cardTop}>
                      <Text style={styles.title}>{item.nombre}</Text>
                      <Text style={styles.badge}>{item.codigo}</Text>
                    </View>
                    <Text style={styles.meta}>
                      {item.categoria} · {item.ubicacion || 'Sin ubicación'}
                    </Text>
                    <Text style={styles.stock}>
                      Stock: {item.stock_actual} {item.unidad} (mín: {item.stock_minimo})
                    </Text>

                    <View style={styles.actionsRow}>
                      <TouchableOpacity
                        style={styles.btnEntrada}
                        onPress={() => registrarMovimiento(item, 'entrada')}
                      >
                        <Text style={styles.btnText}>+ Entrada</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.btnSalida}
                        onPress={() => registrarMovimiento(item, 'salida')}
                      >
                        <Text style={styles.btnText}>- Salida</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.btnReportar}
                        onPress={() => {
                          setItemSeleccionadoId(item.id);
                          setTab('reportes');
                        }}
                      >
                        <Text style={styles.btnText}>Reportar</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              }}
            />
          )}
        </>
      ) : (
        <>
          <View style={styles.formBox}>
            <View style={styles.formHeaderRow}>
              <Text style={styles.subTitle}>
                Nuevo reporte{' '}
                {itemSeleccionadoId ? `(Ítem #${itemSeleccionadoId})` : '(General)'}
              </Text>
              {itemSeleccionadoId !== null && (
                <TouchableOpacity onPress={() => setItemSeleccionadoId(null)}>
                  <Text style={styles.clearLink}>Quitar ítem</Text>
                </TouchableOpacity>
              )}
            </View>

            <TextInput
              style={styles.input}
              placeholder="Título del reporte"
              value={tituloReporte}
              onChangeText={setTituloReporte}
            />
            <TextInput
              style={styles.input}
              placeholder="Descripción breve de la incidencia"
              value={descReporte}
              onChangeText={setDescReporte}
            />

            <View style={styles.sevRow}>
              {(['baja', 'media', 'alta', 'critica'] as SeveridadReporte[]).map((sev) => (
                <TouchableOpacity
                  key={sev}
                  style={[styles.sevBtn, severidad === sev && styles.sevBtnActiva]}
                  onPress={() => setSeveridad(sev)}
                >
                  <Text
                    style={[styles.sevText, severidad === sev && styles.tabTextActiva]}
                  >
                    {sev}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={styles.btnGuardar} onPress={guardarReporte}>
              <Text style={styles.btnText}>Guardar reporte</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={reportes}
            keyExtractor={(rep) => String(rep.id)}
            refreshControl={
              <RefreshControl refreshing={loading} onRefresh={cargarReportes} />
            }
            renderItem={({ item }) => (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.title}>{item.titulo}</Text>
                  <Text style={styles.badge}>{item.estado}</Text>
                </View>
                <Text style={styles.meta}>
                  Severidad: {item.severidad}
                  {item.item_nombre ? ` · Ítem: ${item.item_nombre}` : ''}
                </Text>
                <Text style={styles.desc}>{item.descripcion}</Text>

                {item.estado !== 'resuelto' && (
                  <View style={styles.actionsRow}>
                    {item.estado === 'abierto' && (
                      <TouchableOpacity
                        style={styles.btnSecundario}
                        onPress={() => cambiarEstado(item.id, 'en_revision')}
                      >
                        <Text style={styles.btnText}>En revisión</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={styles.btnEntrada}
                      onPress={() => cambiarEstado(item.id, 'resuelto')}
                    >
                      <Text style={styles.btnText}>Marcar resuelto</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
          />
        </>
      )}

      <Modal
        visible={modalVisible}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <AddItemScreen
          onItemCreated={() => {
            setModalVisible(false);
            setTab('inventario');
            cargarInventario();
          }}
          onCancel={() => setModalVisible(false)}
        />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingTop: 48, backgroundColor: '#f4f6f8' },
  topHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  header: { fontSize: 22, fontWeight: '700', color: '#111827' },
  btnNuevoItem: {
    backgroundColor: '#1d4ed8',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  tabsRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tabBtn: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#e5e7eb',
    alignItems: 'center',
  },
  tabActiva: { backgroundColor: '#1d4ed8' },
  tabText: { fontWeight: '600', color: '#374151' },
  tabTextActiva: { color: '#ffffff' },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  controlsRow: { flexDirection: 'row', gap: 8, marginBottom: 10, alignItems: 'center' },
  filterBtn: {
    flex: 1,
    padding: 9,
    borderRadius: 8,
    backgroundColor: '#e5e7eb',
    alignItems: 'center',
  },
  filterBtnActivo: { backgroundColor: '#fef3c7' },
  filterText: { fontWeight: '600', color: '#1f2937', fontSize: 13 },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 8,
  },
  qtyLabel: { fontSize: 13, fontWeight: '600', color: '#374151', marginRight: 4 },
  qtyInput: { width: 42, paddingVertical: 6, textAlign: 'center', fontWeight: '700' },
  loader: { marginTop: 24 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cardAlerta: { borderColor: '#f59e0b', backgroundColor: '#fffbeb' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 16, fontWeight: '700', color: '#111827', flex: 1, marginRight: 8 },
  badge: {
    fontSize: 12,
    fontWeight: '600',
    backgroundColor: '#e5e7eb',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    color: '#1f2937',
  },
  meta: { fontSize: 13, color: '#6b7280', marginTop: 4 },
  stock: { fontSize: 14, fontWeight: '600', color: '#111827', marginTop: 6 },
  desc: { fontSize: 14, color: '#374151', marginTop: 6 },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  btnEntrada: {
    flex: 1,
    backgroundColor: '#15803d',
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  btnSalida: {
    flex: 1,
    backgroundColor: '#b91c1c',
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  btnSecundario: {
    flex: 1,
    backgroundColor: '#d97706',
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  btnReportar: {
    backgroundColor: '#374151',
    padding: 8,
    paddingHorizontal: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  btnText: { color: '#ffffff', fontWeight: '600', fontSize: 12 },
  formBox: {
    backgroundColor: '#ffffff',
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  formHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  subTitle: { fontSize: 15, fontWeight: '700', color: '#111827' },
  clearLink: { fontSize: 12, fontWeight: '600', color: '#1d4ed8' },
  sevRow: { flexDirection: 'row', gap: 6, marginBottom: 10 },
  sevBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#e5e7eb',
    alignItems: 'center',
  },
  sevBtnActiva: { backgroundColor: '#1d4ed8' },
  sevText: { fontSize: 12, fontWeight: '600', color: '#111827' },
  btnGuardar: { backgroundColor: '#1d4ed8', padding: 10, borderRadius: 8, alignItems: 'center' },
});