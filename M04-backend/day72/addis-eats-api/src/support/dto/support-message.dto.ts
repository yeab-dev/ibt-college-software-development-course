import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class CreateSupportMessageDto {
  @ApiProperty({ example: 'My order is late' })
  @IsString()
  @Length(5, 500)
  body!: string;
}

export class SupportMessageDto {
  @ApiProperty({ example: 1 }) id!: number;
  @ApiProperty({ example: 1 }) userId!: number;
  @ApiProperty({ example: 'My order is late' }) body!: string;
  @ApiProperty({ example: 'ORDER' }) category!: string;
  @ApiProperty({ example: 'LOW' }) urgency!: string;
  @ApiPropertyOptional({ example: 'We have received your message.' }) reply?: string;
}
