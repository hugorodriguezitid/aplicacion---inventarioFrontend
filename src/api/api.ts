import {
  EstadoReporte,
  ItemInventario,
  ReporteOperativo,
  SeveridadReporte,
  TipoMovimiento,
} from '../types/models';

const API_BASE_URL = 'http://172.16.103.89:3000/api';

export interface RespuestaMovimiento {
  mensaje: string;
  movimiento: {
    id: number;
    item_id: number;
    usuario_id: number;
    tipo: TipoMovimiento;
    cantidad: number;
    motivo: string | null;
  };
  stock: {
    anterior: number;
    actual: number;
  };
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Error en la petición al servidor');
  }

  return data as T;
}

export const api = {
  getItems(params?: { q?: string; bajoStock?: boolean }): Promise<ItemInventario[]> {
    const query = new URLSearchParams();
    if (params?.q?.trim()) query.set('q', params.q.trim());
    if (params?.bajoStock) query.set('bajo_stock', 'true');
    const qs = query.toString();
    return request<ItemInventario[]>(`/items${qs ? `?${qs}` : ''}`);
  },

  crearMovimiento(payload: {
    item_id: number;
    usuario_id: number;
    tipo: TipoMovimiento;
    cantidad: number;
    motivo?: string;
  }): Promise<RespuestaMovimiento> {
    return request<RespuestaMovimiento>('/movimientos', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getReportes(estado?: EstadoReporte): Promise<ReporteOperativo[]> {
    const qs = estado ? `?estado=${encodeURIComponent(estado)}` : '';
    return request<ReporteOperativo[]>(`/reportes${qs}`);
  },

  crearReporte(payload: {
    item_id?: number | null;
    usuario_id: number;
    titulo: string;
    descripcion: string;
    severidad: SeveridadReporte;
  }): Promise<ReporteOperativo> {
    return request<ReporteOperativo>('/reportes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  actualizarEstadoReporte(
    id: number,
    estado: EstadoReporte
  ): Promise<{ id: number; estado: EstadoReporte }> {
    return request<{ id: number; estado: EstadoReporte }>(`/reportes/${id}/estado`, {
      method: 'PATCH',
      body: JSON.stringify({ estado }),
    });
  },
};