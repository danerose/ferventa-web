import type { Product } from '@/app/domain/entities';
import type { APIInventoryRepository, PaginatedResult } from '@/app/data/repositories/Inventory/InventoryRepository';

export interface SearchInventoryProductsParams {
  search?: string;
  page?: number;
  limit?: number;
  categoryId?: string;
  brandId?: string;
}

export class SearchInventoryProductsUseCase {
  private readonly inventoryRepository: APIInventoryRepository;

  constructor(inventoryRepository: APIInventoryRepository) {
    this.inventoryRepository = inventoryRepository;
  }

  execute(
    accessToken: string,
    params: SearchInventoryProductsParams = {}
  ): Promise<PaginatedResult<Product>> {
    return this.inventoryRepository.getProductsPaginated(accessToken, {
      search: params.search?.trim() || undefined,
      page: params.page ?? 1,
      limit: params.limit ?? 10,
      categoryId: params.categoryId,
      brandId: params.brandId,
    });
  }
}
