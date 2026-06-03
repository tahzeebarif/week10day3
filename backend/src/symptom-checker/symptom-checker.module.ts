import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SymptomCheckerController } from './symptom-checker.controller';
import { SymptomCheckerService } from './symptom-checker.service';
import { Product, ProductSchema } from '../products/schemas/product.schema';
import { SymptomQuery, SymptomQuerySchema } from './schemas/symptom-query.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Product.name, schema: ProductSchema },
      { name: SymptomQuery.name, schema: SymptomQuerySchema },
    ]),
  ],
  controllers: [SymptomCheckerController],
  providers: [SymptomCheckerService],
})
export class SymptomCheckerModule {}
