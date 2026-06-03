import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from './auth/auth.module';
import { ProductsModule } from './products/products.module';
import { ChatModule } from './chat/chat.module';
import { SpeechModule } from './speech/speech.module';
import { SymptomCheckerModule } from './symptom-checker/symptom-checker.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://localhost:27017/healthcare'),
    AuthModule,
    ProductsModule,
    ChatModule,
    SpeechModule,
    SymptomCheckerModule,
  ],
})
export class AppModule {}
