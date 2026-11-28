import type { MaintenanceOrder, MaintenanceOrderStatus } from '@/app/domain/entities';


export interface RawMaintenanceOrderResponse {
  id?: string;
  _id?: string;
  status?: string;
  laborCost?: number;
  laborPrice?: number;
  notes?: string;
  receptionNotes?: string;
  serviceRequested?: string;
  receptionDate?: string;
  startedAt?: string;
  startDate?: string;
  completedAt?: string;
  notifiedAt?: string;
  deliveredAt?: string;
  endDate?: string;
  diagnosticNotes?: {
    note: string;
    createdAt: string;
    createdBy?: { _id?: string; id?: string; name?: string };
  }[];
  itemsUsed?: {
    product?: {
      id?: string;
      _id?: string;
      sku?: string;
      name?: string;
      stock?: number;
      sealedStock?: number;
      sellingPrice?: number;
      unit?: string;
      brand?: { id?: string; _id?: string; name?: string } | string;
    } | string | null;
    sku?: string;
    name?: string;
    quantity?: number;
    costPriceSnapshot?: number;
    sellingPriceSnapshot?: number;
    addedBy?: { _id?: string; id?: string; name?: string } | null;
    addedAt?: string;
  }[];
  statusHistory?: {
    status: string;
    changedAt: string;
    changedBy?: { _id?: string; id?: string; name?: string };
    notes?: string;
  }[];
  appointment?: {
    id?: string;
    _id?: string;
    scheduledAt?: string;
    status?: string;
    notes?: string;
    serviceRequested?: string;
    receptionNotes?: string;
  } | string | null;
  customer?: {
    id?: string;
    _id?: string;
    name?: string;
    phone?: string;
    email?: string;
  };
  vehicle?: {
    id?: string;
    _id?: string;
    brand?: string;
    model?: string;
    year?: number | string;
    serialNumberLastFour?: string;
    color?: string;
    licensePlate?: string;
  };
  evidence?: {
    stage: string;
    photoUrls: string[];
  }[];
  sale?: {
    id?: string;
    _id?: string;
    folio?: string;
    total?: number;
    paymentMethod?: string;
    paymentReference?: string;
    items?: {
      name: string;
      quantity: number;
      priceSnapshot: number;
    }[];
    seller?: {
      id?: string;
      _id?: string;
      name?: string;
    } | string;
    createdAt?: string;
  } | null;
  assignedMechanic?: string | { id?: string; _id?: string; name?: string } | null;
  mechanic?: string | { id?: string; _id?: string; name?: string } | null;
  branchName?: string;
  branchId?: string;
  bay?: string;
  initialFuelLevel?: number;
  initialMileage?: number;
  inventoryReceived?: {
    spareTire?: boolean;
    jack?: boolean;
    tools?: boolean;
    documents?: boolean;
  };
  createdAt?: string;
  updatedAt?: string;
}

export class MaintenanceOrderModel {
  static toEntity(raw: RawMaintenanceOrderResponse): MaintenanceOrder {
    if (!raw) {
      return {
        id: '',
        _id: '',
        status: 'not_started',
        laborCost: 0,
        laborPrice: 0,
        serviceRequested: 'Servicio de mantenimiento',
        diagnosticNotes: [],
        itemsUsed: [],
        receptionDate: new Date().toISOString(),
        customer: { id: '', _id: '', name: 'Sin nombre' },
        vehicle: { id: '', _id: '', brand: 'Sin marca', model: 'Sin modelo', year: 0, serialNumberLastFour: '' },
        evidence: [],
        sale: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    const id = raw.id || raw._id || '';

    let appointmentObj: MaintenanceOrder['appointment'] = null;
    const apptRaw = typeof raw.appointment === 'object' && raw.appointment !== null ? raw.appointment : null;
    if (raw.appointment) {
      if (typeof raw.appointment === 'string') {
        appointmentObj = { id: raw.appointment, scheduledAt: '', status: '' };
      } else {
        appointmentObj = {
          id: raw.appointment.id || raw.appointment._id || '',
          scheduledAt: raw.appointment.scheduledAt || '',
          status: raw.appointment.status || '',
          notes: raw.appointment.notes,
          serviceRequested: raw.appointment.serviceRequested,
          receptionNotes: raw.appointment.receptionNotes,
        };
      }
    }

    const serviceRequested =
      raw.serviceRequested ||
      apptRaw?.serviceRequested ||
      (raw.notes && !apptRaw?.notes ? raw.notes : undefined) ||
      'Servicio de mantenimiento';

    const rawNotes = raw.notes?.trim();
    const apptNotes = apptRaw?.notes?.trim();
    // Prioritize appointment client notes if present; otherwise use raw.notes if it doesn't just duplicate serviceRequested
    const notes = apptNotes || (rawNotes && rawNotes.toLowerCase() !== serviceRequested.toLowerCase() ? rawNotes : undefined);
    const receptionNotes = raw.receptionNotes || apptRaw?.receptionNotes;

    const startedAt =
      raw.startedAt ||
      raw.startDate ||
      (Array.isArray(raw.statusHistory)
        ? raw.statusHistory.find((h) => h.status === 'in_progress')?.changedAt
        : undefined);

    const completedAt =
      raw.completedAt ||
      (Array.isArray(raw.statusHistory)
        ? raw.statusHistory.find((h) => h.status === 'completed')?.changedAt
        : undefined);

    const deliveredAt =
      raw.deliveredAt ||
      raw.endDate ||
      (Array.isArray(raw.statusHistory)
        ? raw.statusHistory.find((h) => h.status === 'delivered')?.changedAt
        : undefined);

    return {
      id,
      _id: id,
      status: (raw.status as MaintenanceOrderStatus) || 'not_started',
      laborCost: raw.laborCost || raw.laborPrice || 0,
      laborPrice: raw.laborPrice || raw.laborCost || 0,
      notes,
      receptionNotes,
      serviceRequested,
      appointment: appointmentObj,
      diagnosticNotes: raw.diagnosticNotes || [],
      itemsUsed: Array.isArray(raw.itemsUsed)
        ? raw.itemsUsed.map((item) => {
            const prodObj =
              item.product && typeof item.product === 'object' ? item.product : null;
            const productId = prodObj
              ? String(prodObj.id || prodObj._id || '')
              : String(item.product || '');
            return {
              productId,
              product: prodObj
                ? {
                    ...prodObj,
                    id: String(prodObj.id || prodObj._id || ''),
                  }
                : null,
              sku: item.sku || prodObj?.sku || '',
              name: item.name || prodObj?.name || 'Insumo',
              quantity: Number(item.quantity) || 1,
              costPriceSnapshot: Number(item.costPriceSnapshot) || 0,
              sellingPriceSnapshot: Number(item.sellingPriceSnapshot) || 0,
              addedBy: item.addedBy || null,
              addedAt: item.addedAt,
            };
          })
        : [],
      receptionDate: raw.receptionDate || raw.createdAt,
      startedAt,
      completedAt,
      notifiedAt: raw.notifiedAt,
      deliveredAt,
      statusHistory: raw.statusHistory || [],
      notifications: (() => {
        const rawAny = raw as Record<string, unknown>;
        const list: { sentAt: string; sentBy?: { _id?: string; id?: string; name?: string }; channel: string; notes?: string }[] = [];

        const candidateLists = [
          rawAny.notificationHistory,
          rawAny.notifications,
          rawAny.whatsappHistory,
          rawAny.notificationLogs,
          rawAny.notificationsLog,
          rawAny.whatsappNotifications,
        ];

        for (const candidate of candidateLists) {
          if (Array.isArray(candidate) && candidate.length > 0) {
            for (const n of candidate as Record<string, unknown>[]) {
              if (!n) continue;
              const sentByObj = n.sentBy && typeof n.sentBy === 'object'
                ? {
                    _id: (n.sentBy as { _id?: string; id?: string })._id,
                    id: (n.sentBy as { _id?: string; id?: string }).id || (n.sentBy as { _id?: string; id?: string })._id,
                    name: (n.sentBy as { name?: string }).name,
                  }
                : undefined;

              const sentAt = String(n.sentAt || n.createdAt || n.date || new Date().toISOString());
              const notes = String(n.notes || n.message || n.text || '');
              const channel = String(n.channel || 'WhatsApp');

              list.push({
                sentAt,
                sentBy: sentByObj,
                channel,
                notes,
              });
            }
            break; // Stop at first non-empty list found
          }
        }

        // If list is empty but notifiedAt exists, create initial fallback
        if (list.length === 0 && raw.notifiedAt) {
          list.push({
            sentAt: raw.notifiedAt,
            channel: 'WhatsApp',
            notes: 'Vehículo listo para entrega',
          });
        }

        // Sort descending by date (most recent first)
        return list.sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime());
      })(),
      customer: {
        id: raw.customer?.id || raw.customer?._id || '',
        _id: raw.customer?._id || raw.customer?.id || '',
        name: raw.customer?.name || 'Sin nombre',
        phone: raw.customer?.phone,
        email: raw.customer?.email,
      },
      vehicle: {
        id: raw.vehicle?.id || raw.vehicle?._id || '',
        _id: raw.vehicle?._id || raw.vehicle?.id || '',
        brand: raw.vehicle?.brand || 'Sin marca',
        model: raw.vehicle?.model || 'Sin modelo',
        year: raw.vehicle?.year || 0,
        serialNumberLastFour: raw.vehicle?.serialNumberLastFour || '',
        color: raw.vehicle?.color,
        licensePlate: raw.vehicle?.licensePlate,
      },
      evidence: raw.evidence || [],
      sale: raw.sale
        ? {
            id: raw.sale.id || raw.sale._id,
            _id: raw.sale._id || raw.sale.id,
            folio: raw.sale.folio,
            total: raw.sale.total,
            paymentMethod: raw.sale.paymentMethod,
            paymentReference: raw.sale.paymentReference,
            items: Array.isArray(raw.sale.items) ? raw.sale.items : [],
            seller: raw.sale.seller,
            createdAt: raw.sale.createdAt,
          }
        : null,
      assignedMechanic: raw.assignedMechanic,
      mechanic: raw.mechanic,
      branchName: raw.branchName,
      branchId: raw.branchId,
      bay: raw.bay,
      initialFuelLevel: raw.initialFuelLevel,
      initialMileage: raw.initialMileage,
      inventoryReceived: raw.inventoryReceived,
      createdAt: raw.createdAt || new Date().toISOString(),
      updatedAt: raw.updatedAt || new Date().toISOString(),
    };
  }
}
