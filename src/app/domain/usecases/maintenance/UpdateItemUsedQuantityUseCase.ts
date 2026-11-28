import type { IMaintenanceRepository } from '@/app/domain/repository/Maintenance/IMaintenanceRepository';
import type { MaintenanceOrder } from '@/app/domain/entities';

export class UpdateItemUsedQuantityUseCase {
  private readonly maintenanceRepository: IMaintenanceRepository;

  constructor(maintenanceRepository: IMaintenanceRepository) {
    this.maintenanceRepository = maintenanceRepository;
  }

  execute(id: string, productId: string, quantity: number): Promise<MaintenanceOrder> {
    if (!id || !id.trim()) {
      throw new Error('El ID de la orden de mantenimiento es requerido');
    }
    if (!productId || !productId.trim()) {
      throw new Error('El ID del producto es requerido');
    }
    if (!quantity || quantity < 1) {
      throw new Error('La cantidad debe ser mayor o igual a 1');
    }
    return this.maintenanceRepository.updateItemUsedQuantity(id.trim(), productId.trim(), quantity);
  }
}
