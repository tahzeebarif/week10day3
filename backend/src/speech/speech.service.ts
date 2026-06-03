import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { OpenAI } from 'openai';
import * as fs from 'fs';
import { VoiceQuery, VoiceQueryDocument } from './schemas/voice-query.schema';

@Injectable()
export class SpeechService {
  private groq: OpenAI;

  constructor(
    @InjectModel(VoiceQuery.name)
    private voiceQueryModel: Model<VoiceQueryDocument>,
  ) {
    this.groq = new OpenAI({
      apiKey: process.env.GROQ_API_KEY,
      baseURL: 'https://api.groq.com/openai/v1',
    });
  }

  async transcribe(
    file: Express.Multer.File,
    userId?: string,
  ): Promise<{ text: string }> {
    try {
      const response = await this.groq.audio.transcriptions.create({
        file: fs.createReadStream(file.path),
        model: 'whisper-large-v3',
        language: 'en',
      });

      const text = response.text?.trim();

      // Persist voice query for analytics
      await this.voiceQueryModel.create({
        transcribedText: text,
        inputType: 'voice',
        userId: userId ?? undefined,
        audioDurationMs: 0,
      });

      return { text };
    } catch (error) {
      const status = error?.status ?? error?.response?.status;
      const message = error?.message || String(error);
      console.error('Whisper transcription error:', { status, message, error });

      if (status === 401) {
        throw new InternalServerErrorException('Groq API key is invalid or missing');
      }
      if (status === 429) {
        throw new InternalServerErrorException('Groq quota exceeded or rate limited');
      }
      throw new InternalServerErrorException(`Speech transcription failed: ${message}`);
    } finally {
      // Clean up temp file
      fs.unlink(file.path, () => {});
    }
  }
}
