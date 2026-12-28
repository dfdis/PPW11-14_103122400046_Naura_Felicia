import { IsOptional, IsString, MaxLength } from 'class-validator';

export class AnalyzeInventoryDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  question?: string;
}
