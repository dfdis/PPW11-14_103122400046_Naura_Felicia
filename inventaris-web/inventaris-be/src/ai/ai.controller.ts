import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { AiService } from './ai.service.js';
import { AnalyzeInventoryDto } from './dto/analyze-inventory.dto.js';
import { GenerateDescriptionDto } from './dto/generate-description.dto.js';

@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('generate-description')
  @HttpCode(HttpStatus.OK)
  generateDescription(@Body() dto: GenerateDescriptionDto) {
    return this.aiService.generateProductDescription(dto);
  }

  @Post('analyze-inventory')
  @HttpCode(HttpStatus.OK)
  analyzeInventory(@Body() dto: AnalyzeInventoryDto) {
    return this.aiService.analyzeInventory(dto);
  }
}
