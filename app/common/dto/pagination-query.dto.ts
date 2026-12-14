import { IsNotEmpty, IsString } from 'class-validator';

/** 对照 router-schema 中 list 类接口的 page / size（query 字符串） */
export class PaginationQueryDto {
  @IsString()
  @IsNotEmpty()
  page: string;

  @IsString()
  @IsNotEmpty()
  size: string;
}