import { BadRequestException, ArgumentMetadata } from '@nestjs/common';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';
import { supplierSchema, stripDefaults } from '@nodedr-restaurant/types';

describe('InventoryController validation', () => {
  const inventoryService: any = {
    updateSupplier: jest.fn().mockResolvedValue({ id: 'sup1', name: 'Acme' }),
  } as any;

  const branchAccess = { assertAccess: jest.fn().mockResolvedValue(undefined) } as never;

  const controller = new InventoryController(
    inventoryService as unknown as InventoryService,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    branchAccess,
  ) as unknown as InventoryController;

  it('updateSupplier rejects empty name', async () => {
    const pipe = new ZodValidationPipe(supplierSchema.partial());
    await expect(
      pipe.transform({ name: '' } as unknown, { type: 'body', name: 'body' } as ArgumentMetadata),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('updateSupplier accepts valid body and leaves omitted fields undefined', async () => {
    const pipe = new ZodValidationPipe(stripDefaults(supplierSchema).partial());
    const validated = await pipe.transform(
      { name: 'Renamed Supplier' } as unknown,
      { type: 'body', name: 'body' } as ArgumentMetadata,
    );
    expect(validated).toEqual({ name: 'Renamed Supplier' });
    expect((validated as Record<string, unknown>).isActive).toBeUndefined();

    await expect(
      controller.updateSupplier({ restaurantId: 'r1' } as never, 'b1', 'sup1', validated as Record<string, unknown>),
    ).resolves.toEqual({ id: 'sup1', name: 'Renamed Supplier' });
    expect(inventoryService.updateSupplier).toHaveBeenCalledWith('b1', 'sup1', {
      name: 'Renamed Supplier',
    });
  });
});
