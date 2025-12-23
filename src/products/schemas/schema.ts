import { Prop, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ProductDocument = HydratedDocument<Product>;

export class Product {
  @Prop({
    required: true,
  })
  name: string;
  @Prop({
    required: true,
  })
  price: number;
  @Prop({
    required: true,
  })
  description?: string;
}
export const ProductSchema = SchemaFactory.createForClass(Product);
