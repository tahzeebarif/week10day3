import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { SymptomCheckerService } from './symptom-checker.service';
import { IsString, IsOptional, IsIn } from 'class-validator';

class SymptomCheckerDto {
  @IsString()
  symptomText: string;

  @IsOptional()
  @IsIn(['text', 'voice'])
  inputType?: 'text' | 'voice';
}

@Controller('symptom-checker')
export class SymptomCheckerController {
  constructor(private symptomCheckerService: SymptomCheckerService) {}

  @UseGuards(AuthGuard('jwt'))
  @Post()
  check(@Body() dto: SymptomCheckerDto, @Request() req) {
    return this.symptomCheckerService.checkSymptoms(
      dto.symptomText,
      req.user?.userId,
      dto.inputType || 'text',
    );
  }
}
