import React, { useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  Badge,
  Box,
  Flex,
  Icon,
  NumberInput,
  PrimaryButton,
  SecondaryButton,
  Select,
  Stack,
  TertiaryButton,
  Text,
  TextInput,
} from '@/app/presentation/components';
import { useAuthStore, useMaintenanceStore } from '@/app/presentation/stores';
import type { AdminMaintenanceOrder, MaintenanceItemUsed, Product } from '@/app/domain';
import { ServiceStatus } from '@/core/enums';
import {
  buildPageNumbers,
  formatCommentDate,
  formatCurrency,
  getPaginationRange,
} from '@/core/utils';

export interface MaintenanceSuppliesSectionProps {
  order: AdminMaintenanceOrder;
  onFeedback?: (type: 'success' | 'error', message: string) => void;
}

export const MaintenanceSuppliesSectionOrganism: React.FC<MaintenanceSuppliesSectionProps> = ({
  order,
  onFeedback,
}) => {
  const accessToken = useAuthStore((s) => s.accessToken);
  const {
    inventoryProducts,
    inventoryPage,
    inventoryLimit,
    inventoryTotal,
    inventoryTotalPages,
    inventorySearch,
    inventoryLoading,
    updatingItems,
    fetchInventoryProducts,
    setInventorySearch,
    setInventoryPage,
    setInventoryLimit,
    addItemUsed,
    updateItemUsedQuantity,
    removeItemUsed,
  } = useMaintenanceStore(
    useShallow((s) => ({
      inventoryProducts: s.inventoryProducts,
      inventoryPage: s.inventoryPage,
      inventoryLimit: s.inventoryLimit,
      inventoryTotal: s.inventoryTotal,
      inventoryTotalPages: s.inventoryTotalPages,
      inventorySearch: s.inventorySearch,
      inventoryLoading: s.inventoryLoading,
      updatingItems: s.updatingItems,
      fetchInventoryProducts: s.fetchInventoryProducts,
      setInventorySearch: s.setInventorySearch,
      setInventoryPage: s.setInventoryPage,
      setInventoryLimit: s.setInventoryLimit,
      addItemUsed: s.addItemUsed,
      updateItemUsedQuantity: s.updateItemUsedQuantity,
      removeItemUsed: s.removeItemUsed,
    }))
  );

  const [isCatalogOpen, setIsCatalogOpen] = useState(true);
  const [searchInput, setSearchInput] = useState(inventorySearch);
  const [qtyByProductId, setQtyByProductId] = useState<Record<string, string>>({});
  const [addingProductId, setAddingProductId] = useState<string | null>(null);
  const isFirstSearchSync = useRef(true);

  const isDelivered = order.status === ServiceStatus.Delivered;
  const hasLinkedSale = Boolean(order.sale);
  const isLocked = isDelivered || hasLinkedSale;
  const itemsUsed = order.itemsUsed || [];

  // Reset search and draft quantities when switching between orders
  useEffect(() => {
    setSearchInput('');
    setInventorySearch('');
    setQtyByProductId({});
  }, [order.id, setInventorySearch]);

  // Fetch paginated inventory when catalog is open or pagination/search changes
  useEffect(() => {
    if (!accessToken || !isCatalogOpen || isLocked) return;
    fetchInventoryProducts(accessToken, {
      search: inventorySearch,
      page: inventoryPage,
      limit: inventoryLimit,
    });
  }, [accessToken, isCatalogOpen, isLocked, inventorySearch, inventoryPage, inventoryLimit, fetchInventoryProducts]);

  // Debounce search input updates into store
  useEffect(() => {
    if (isFirstSearchSync.current) {
      isFirstSearchSync.current = false;
      return;
    }
    const timer = setTimeout(() => {
      setInventorySearch(searchInput);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, setInventorySearch]);

  const itemsSubtotal = itemsUsed.reduce(
    (sum, item) => sum + (item.sellingPriceSnapshot || 0) * (item.quantity || 1),
    0
  );

  const { startItem, endItem } = getPaginationRange(
    inventoryPage,
    inventoryLimit,
    inventoryTotal
  );
  const pageNumbers = buildPageNumbers(inventoryPage, inventoryTotalPages);

  const getDraftQuantity = (productId: string): number => {
    const raw = qtyByProductId[productId];
    const parsed = parseInt(raw || '1', 10);
    return Number.isNaN(parsed) || parsed < 1 ? 1 : parsed;
  };

  const handleAddProduct = async (product: Product) => {
    if (!accessToken || isLocked) return;
    const prodId = product.id || product._id || '';
    if (!prodId) return;
    const qty = getDraftQuantity(prodId);
    setAddingProductId(prodId);
    try {
      const ok = await addItemUsed(accessToken, order.id, prodId, qty);
      if (ok) {
        setQtyByProductId((prev) => ({ ...prev, [prodId]: '1' }));
        onFeedback?.('success', `Se agregó ${qty}x ${product.name} a la orden.`);
      } else {
        onFeedback?.('error', 'No se pudo agregar el insumo a la orden.');
      }
    } finally {
      setAddingProductId(null);
    }
  };

  const handleChangeItemQty = async (item: MaintenanceItemUsed, nextQty: number) => {
    if (!accessToken || isLocked || nextQty < 1 || !item.productId) return;
    const ok = await updateItemUsedQuantity(accessToken, order.id, item.productId, nextQty);
    if (!ok) {
      onFeedback?.('error', 'No se pudo actualizar la cantidad del insumo.');
    }
  };

  const handleRemoveItem = async (item: MaintenanceItemUsed) => {
    if (!accessToken || isLocked || !item.productId) return;
    const ok = await removeItemUsed(accessToken, order.id, item.productId);
    if (ok) {
      onFeedback?.('success', `Se quitó ${item.name} de la orden.`);
    } else {
      onFeedback?.('error', 'No se pudo quitar el insumo de la orden.');
    }
  };

  return (
    <Box bg="base-100" rounded="DEFAULT" className="p-4 border border-base-300 shadow-xs space-y-4">
      {/* Header */}
      <Flex justify="between" align="center" wrap gap="xs">
        <Flex align="center" gap="xs">
          <Icon name="Package" size="sm" className="text-primary" />
          <Text size="xs" weight="bold" variant="muted" className="uppercase tracking-wider">
            Insumos y Refacciones Utilizadas
          </Text>
        </Flex>
        <Flex align="center" gap="xs">
          <Badge variant="soft" color="primary" size="xs">
            {itemsUsed.length} {itemsUsed.length === 1 ? 'insumo' : 'insumos'}
          </Badge>
          {!isLocked && (
            <SecondaryButton
              size="xs"
              onClick={() => setIsCatalogOpen((prev) => !prev)}
              iconStart={<Icon name={isCatalogOpen ? 'ChevronUp' : 'Plus'} size="xs" />}
            >
              {isCatalogOpen ? 'Ocultar Inventario' : 'Agregar del Inventario'}
            </SecondaryButton>
          )}
        </Flex>
      </Flex>

      {/* Non-deduction notice */}
      <Box bg="base-200" rounded="DEFAULT" className="p-2.5 border border-base-300">
        <Flex align="center" gap="xs">
          <Icon name="Info" size="xs" className="text-info shrink-0" />
          <Text size="xs" variant="muted">
            {isDelivered
              ? 'Orden entregada. La lista de insumos registrados es de solo lectura.'
              : hasLinkedSale
                ? 'Esta orden ya tiene un ticket de venta vinculado. Desvincúlalo si necesitas modificar los insumos.'
                : 'Agregar insumos aquí solo los registra en la orden; no descuenta stock hasta que se cobre el ticket en caja.'}
          </Text>
        </Flex>
      </Box>

      {/* Added Supplies List */}
      {itemsUsed.length === 0 ? (
        <Box bg="base-200" rounded="DEFAULT" className="p-4 text-center border border-dashed border-base-300">
          <Text size="xs" variant="muted">
            No se han agregado refacciones ni insumos del inventario a esta orden.
          </Text>
        </Box>
      ) : (
        <Stack spacing="xs">
          <Stack spacing="xs" className="max-h-60 overflow-y-auto pr-1">
            {itemsUsed.map((item) => {
              const currentStock = item.product?.stock;
              const stockColor =
                currentStock === undefined
                  ? 'neutral'
                  : currentStock <= 0
                    ? 'error'
                    : currentStock < item.quantity
                      ? 'warning'
                      : 'success';

              return (
                <Box
                  key={item.productId || item.sku}
                  bg="base-200"
                  rounded="DEFAULT"
                  className="p-3 border border-base-300"
                >
                  <Flex justify="between" align="center" gap="sm" wrap>
                    <Box className="min-w-0 flex-1">
                      <Flex align="center" gap="xs" wrap>
                        <Text size="xs" weight="bold" className="text-base-content truncate">
                          {item.name}
                        </Text>
                        {item.sku && (
                          <Badge variant="outline" color="neutral" size="xs" className="font-mono">
                            {item.sku}
                          </Badge>
                        )}
                        {currentStock !== undefined && (
                          <Badge variant="soft" color={stockColor} size="xs">
                            Stock: {currentStock}
                          </Badge>
                        )}
                      </Flex>
                      <Flex align="center" gap="xs" wrap className="mt-1">
                        <Text size="xs" variant="muted">
                          P. Unit: {formatCurrency(item.sellingPriceSnapshot)}
                        </Text>
                        {item.addedBy?.name && (
                          <Text size="xs" variant="muted">
                            • Agregó: {item.addedBy.name}
                          </Text>
                        )}
                        {item.addedAt && (
                          <Text size="xs" variant="mono">
                            • {formatCommentDate(item.addedAt)}
                          </Text>
                        )}
                      </Flex>
                    </Box>

                    <Flex align="center" gap="xs" className="shrink-0">
                      {!isLocked ? (
                        <Flex align="center" gap="xs" className="bg-base-100 px-1.5 py-0.5 rounded-DEFAULT border border-base-300">
                          <TertiaryButton
                            size="xs"
                            className="h-6 min-h-6 px-1.5"
                            disabled={updatingItems || item.quantity <= 1}
                            onClick={() => handleChangeItemQty(item, item.quantity - 1)}
                            title="Disminuir cantidad"
                          >
                            <Icon name="Minus" size="xs" />
                          </TertiaryButton>
                          <Text as="span" size="xs" weight="bold" variant="mono" className="min-w-[20px] text-center">
                            {item.quantity}
                          </Text>
                          <TertiaryButton
                            size="xs"
                            className="h-6 min-h-6 px-1.5"
                            disabled={updatingItems}
                            onClick={() => handleChangeItemQty(item, item.quantity + 1)}
                            title="Aumentar cantidad"
                          >
                            <Icon name="Plus" size="xs" />
                          </TertiaryButton>
                        </Flex>
                      ) : (
                        <Badge variant="soft" color="neutral" size="xs" className="font-mono">
                          {item.quantity}x
                        </Badge>
                      )}

                      <Text size="xs" weight="bold" variant="mono" className="text-primary min-w-[70px] text-right">
                        {formatCurrency(item.sellingPriceSnapshot * item.quantity)}
                      </Text>

                      {!isLocked && (
                        <TertiaryButton
                          size="xs"
                          color="error"
                          className="h-6 min-h-6 px-1.5"
                          disabled={updatingItems}
                          onClick={() => handleRemoveItem(item)}
                          title="Quitar insumo de la orden"
                        >
                          <Icon name="Trash2" size="xs" />
                        </TertiaryButton>
                      )}
                    </Flex>
                  </Flex>
                </Box>
              );
            })}
          </Stack>

          <Flex justify="between" align="center" className="pt-2 border-t border-base-300">
            <Text size="xs" weight="semibold" variant="muted">
              Subtotal Estimado en Insumos / Refacciones
            </Text>
            <Text size="sm" weight="bold" variant="mono" className="text-primary">
              {formatCurrency(itemsSubtotal)}
            </Text>
          </Flex>
        </Stack>
      )}

      {/* Paginated Inventory Browser */}
      {!isLocked && isCatalogOpen && (
        <Box bg="base-200" rounded="DEFAULT" className="p-3 border border-base-300 space-y-3">
          <Flex justify="between" align="center" wrap gap="xs">
            <Flex align="center" gap="xs">
              <Icon name="Boxes" size="xs" className="text-primary" />
              <Text size="xs" weight="bold" className="uppercase tracking-wider">
                Insumos Disponibles en Inventario
              </Text>
            </Flex>
            <TertiaryButton
              size="xs"
              onClick={() =>
                accessToken &&
                fetchInventoryProducts(accessToken, {
                  search: inventorySearch,
                  page: inventoryPage,
                  limit: inventoryLimit,
                })
              }
              title="Actualizar inventario"
            >
              <Icon name="RefreshCw" size="xs" className={inventoryLoading ? 'animate-spin' : ''} />
            </TertiaryButton>
          </Flex>

          {/* Search Bar */}
          <Flex align="center" gap="xs">
            <Box className="relative flex-1">
              <Box className="absolute left-2.5 top-1/2 -translate-y-1/2 text-base-content/40 pointer-events-none z-10 flex items-center">
                <Icon name="Search" size="xs" />
              </Box>
              <TextInput
                size="sm"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Buscar insumo por nombre, SKU o compatibilidad..."
                className="pl-8"
              />
            </Box>
            {searchInput && (
              <TertiaryButton
                size="xs"
                onClick={() => {
                  setSearchInput('');
                  setInventorySearch('');
                }}
                title="Limpiar búsqueda"
              >
                <Icon name="X" size="xs" />
              </TertiaryButton>
            )}
          </Flex>

          {/* Product List */}
          {inventoryLoading ? (
            <Stack spacing="xs">
              <Box bg="base-100" rounded="DEFAULT" className="h-14 border border-base-300 skeleton" />
              <Box bg="base-100" rounded="DEFAULT" className="h-14 border border-base-300 skeleton" />
              <Box bg="base-100" rounded="DEFAULT" className="h-14 border border-base-300 skeleton" />
            </Stack>
          ) : inventoryProducts.length === 0 ? (
            <Box bg="base-100" rounded="DEFAULT" className="p-6 text-center border border-dashed border-base-300">
              <Text size="xs" variant="muted">
                {inventorySearch
                  ? `No se encontraron insumos en inventario para "${inventorySearch}".`
                  : 'No hay insumos activos registrados en el inventario.'}
              </Text>
            </Box>
          ) : (
            <Stack spacing="xs" className="max-h-72 overflow-y-auto pr-1">
              {inventoryProducts.map((product) => {
                const prodId = product.id || product._id || '';
                const existingEntry = itemsUsed.find((i) => i.productId === prodId);
                const brandName =
                  typeof product.brand === 'object' && product.brand?.name
                    ? product.brand.name
                    : '';
                const stockColor =
                  product.stock <= 0
                    ? 'error'
                    : product.stock <= product.minStock
                      ? 'warning'
                      : 'success';

                return (
                  <Box
                    key={prodId}
                    bg="base-100"
                    rounded="DEFAULT"
                    className="p-2.5 border border-base-300 hover:border-primary/40 transition-colors"
                  >
                    <Flex justify="between" align="center" gap="sm" wrap>
                      <Box className="min-w-0 flex-1">
                        <Flex align="center" gap="xs" wrap>
                          <Text size="xs" weight="bold" className="text-base-content truncate">
                            {product.name}
                          </Text>
                          {brandName && (
                            <Badge variant="soft" color="primary" size="xs">
                              {brandName}
                            </Badge>
                          )}
                          {existingEntry && (
                            <Badge variant="soft" color="info" size="xs">
                              En orden: {existingEntry.quantity}x
                            </Badge>
                          )}
                        </Flex>
                        <Flex align="center" gap="xs" wrap className="mt-1">
                          <Text size="xs" variant="mono">
                            SKU: {product.sku}
                          </Text>
                          <Badge variant="soft" color={stockColor} size="xs">
                            Stock: {product.stock}
                          </Badge>
                          {Boolean(product.sealedStock && product.sealedStock > 0) && (
                            <Badge variant="outline" color="info" size="xs">
                              +{product.sealedStock} en caja
                            </Badge>
                          )}
                          <Text size="xs" weight="bold" className="text-primary">
                            {formatCurrency(product.sellingPrice)}
                          </Text>
                        </Flex>
                      </Box>

                      <Flex align="center" gap="xs" className="shrink-0">
                        <NumberInput
                          size="xs"
                          allowDecimal={false}
                          allowNegative={false}
                          value={qtyByProductId[prodId] ?? '1'}
                          onChange={(e) =>
                            setQtyByProductId((prev) => ({
                              ...prev,
                              [prodId]: e.target.value,
                            }))
                          }
                          className="w-14 text-center"
                          title="Cantidad a agregar"
                        />
                        <PrimaryButton
                          size="xs"
                          color="primary"
                          disabled={updatingItems}
                          loading={addingProductId === prodId}
                          onClick={() => handleAddProduct(product)}
                          iconStart={<Icon name="Plus" size="xs" />}
                        >
                          Agregar
                        </PrimaryButton>
                      </Flex>
                    </Flex>
                  </Box>
                );
              })}
            </Stack>
          )}

          {/* Pagination Footer (10 per page default) */}
          <Flex
            justify="between"
            align="center"
            wrap
            gap="sm"
            className="pt-2 border-t border-base-300"
          >
            <Flex align="center" gap="xs" wrap>
              <Text size="xs" variant="muted">
                Mostrando{' '}
                <Text as="strong" size="xs" weight="bold">
                  {startItem}
                </Text>{' '}
                -{' '}
                <Text as="strong" size="xs" weight="bold">
                  {endItem}
                </Text>{' '}
                de{' '}
                <Text as="strong" size="xs" weight="bold">
                  {inventoryTotal}
                </Text>
              </Text>
              <Select
                size="xs"
                fullWidth={false}
                value={inventoryLimit}
                onChange={(e) => setInventoryLimit(Number(e.target.value))}
                options={[
                  { value: 10, label: '10 por pág.' },
                  { value: 25, label: '25 por pág.' },
                  { value: 50, label: '50 por pág.' },
                ]}
              />
            </Flex>

            <Flex align="center" gap="xs">
              <SecondaryButton
                size="xs"
                onClick={() => setInventoryPage(Math.max(1, inventoryPage - 1))}
                disabled={inventoryPage <= 1 || inventoryLoading}
                iconStart={<Icon name="ChevronLeft" size="xs" />}
              >
                Anterior
              </SecondaryButton>

              <Flex gap="xs" align="center">
                {pageNumbers.map((p, idx) =>
                  typeof p === 'number' ? (
                    p === inventoryPage ? (
                      <PrimaryButton key={idx} size="xs" color="neutral" className="min-w-[28px]">
                        {p}
                      </PrimaryButton>
                    ) : (
                      <SecondaryButton
                        key={idx}
                        size="xs"
                        onClick={() => setInventoryPage(p)}
                        className="min-w-[28px]"
                      >
                        {p}
                      </SecondaryButton>
                    )
                  ) : (
                    <Text key={idx} size="xs" variant="muted" className="px-1">
                      ...
                    </Text>
                  )
                )}
              </Flex>

              <SecondaryButton
                size="xs"
                onClick={() => setInventoryPage(Math.min(inventoryTotalPages, inventoryPage + 1))}
                disabled={inventoryPage >= inventoryTotalPages || inventoryTotalPages === 0 || inventoryLoading}
                iconEnd={<Icon name="ChevronRight" size="xs" />}
              >
                Siguiente
              </SecondaryButton>
            </Flex>
          </Flex>
        </Box>
      )}
    </Box>
  );
};
