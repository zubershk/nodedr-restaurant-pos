import { BadRequestException, ArgumentMetadata } from '@nestjs/common';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { MenuController } from './menu.controller';
import { MenuService } from './menu.service';
import {
  menuCategorySchema,
  menuItemSchema,
  stationSchema,
  stripDefaults,
} from '@nodedr-restaurant/types';

describe('MenuController validation', () => {
  const menuService = {
    createStation: jest.fn().mockResolvedValue({ id: 's1', name: 'Grill' }),
    updateCategory: jest.fn().mockResolvedValue({ id: 'c1', name: 'Mains' }),
    updateItem: jest.fn().mockResolvedValue({ id: 'i1', name: 'Soup' }),
  } as unknown as MenuService;

  const branchAccess = { assertAccess: jest.fn().mockResolvedValue(undefined) } as never;

  const controller = new MenuController(menuService, branchAccess) as unknown as MenuController;

  it('createStation rejects empty name', async () => {
    const pipe = new ZodValidationPipe(stationSchema);
    await expect(
      pipe.transform({ name: '' } as unknown, { type: 'body', name: 'body' } as ArgumentMetadata),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('createStation accepts valid body', async () => {
    const pipe = new ZodValidationPipe(stationSchema);
    const validated = await pipe.transform(
      { name: 'Grill' } as unknown,
      { type: 'body', name: 'body' } as ArgumentMetadata,
    );
    await expect(
      controller.createStation({ restaurantId: 'r1' } as never, 'b1', validated as { name: string; printerName?: string }),
    ).resolves.toEqual({ id: 's1', name: 'Grill' });
    expect(menuService.createStation).toHaveBeenCalledWith('b1', 'Grill', undefined);
  });

  it('updateCategory rejects empty name', async () => {
    const pipe = new ZodValidationPipe(menuCategorySchema.partial());
    await expect(
      pipe.transform({ name: '' } as unknown, { type: 'body', name: 'body' } as ArgumentMetadata),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('updateCategory accepts valid body and leaves omitted fields undefined', async () => {
    const pipe = new ZodValidationPipe(stripDefaults(menuCategorySchema).partial());
    const validated = await pipe.transform(
      { name: 'Renamed' } as unknown,
      { type: 'body', name: 'body' } as ArgumentMetadata,
    );
    expect(validated).toEqual({ name: 'Renamed' });
    expect((validated as Record<string, unknown>).sortOrder).toBeUndefined();
    expect((validated as Record<string, unknown>).isActive).toBeUndefined();
    expect((validated as Record<string, unknown>).showOnWebsite).toBeUndefined();

    await expect(
      controller.updateCategory({ restaurantId: 'r1' } as never, 'b1', 'c1', validated as Record<string, unknown>),
    ).resolves.toEqual({ id: 'c1', name: 'Mains' });
    expect(menuService.updateCategory).toHaveBeenCalledWith('b1', 'c1', { name: 'Renamed' });
  });

  it('updateItem rejects empty name', async () => {
    const pipe = new ZodValidationPipe(menuItemSchema.partial());
    await expect(
      pipe.transform({ name: '' } as unknown, { type: 'body', name: 'body' } as ArgumentMetadata),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('updateItem accepts valid body', async () => {
    const pipe = new ZodValidationPipe(menuItemSchema.partial());
    const validated = await pipe.transform(
      { name: 'Soup' } as unknown,
      { type: 'body', name: 'body' } as ArgumentMetadata,
    );
    await expect(
      controller.updateItem({ restaurantId: 'r1' } as never, 'b1', 'i1', validated as Record<string, unknown>),
    ).resolves.toEqual({ id: 'i1', name: 'Soup' });
    expect(menuService.updateItem).toHaveBeenCalledWith('b1', 'i1', undefined, { name: 'Soup' });
  });
});
