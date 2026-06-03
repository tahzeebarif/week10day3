import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  UseGuards,
  Request,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '@nestjs/passport';
import { SpeechService } from './speech.service';
import { diskStorage } from 'multer';
import { extname } from 'path';
import * as os from 'os';

@Controller('speech')
export class SpeechController {
  constructor(private speechService: SpeechService) {}

  @UseGuards(AuthGuard('jwt'))
  @Post('transcribe')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: os.tmpdir(),
        filename: (_req, file, cb) => {
          const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `voice-${unique}${extname(file.originalname)}`);
        },
      }),
      limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB Whisper limit
      fileFilter: (_req, file, cb) => {
        const allowed = /webm|mp4|mp3|wav|ogg|m4a/;
        if (allowed.test(extname(file.originalname).toLowerCase()) || allowed.test(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new BadRequestException('Unsupported audio format'), false);
        }
      },
    }),
  )
  async transcribe(
    @UploadedFile() file: Express.Multer.File,
    @Request() req,
  ) {
    if (!file) throw new BadRequestException('No audio file provided');
    return this.speechService.transcribe(file, req.user?.userId);
  }
}
