import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SpeechController } from './speech.controller';
import { SpeechService } from './speech.service';
import { VoiceQuery, VoiceQuerySchema } from './schemas/voice-query.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: VoiceQuery.name, schema: VoiceQuerySchema },
    ]),
  ],
  controllers: [SpeechController],
  providers: [SpeechService],
})
export class SpeechModule {}
