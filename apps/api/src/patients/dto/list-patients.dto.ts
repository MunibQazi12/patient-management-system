import { Type } from 'class-transformer';
import { IsIn, IsInt, Max, Min } from 'class-validator';

import { PlainText } from '../../common/fields.js';

const SORT_FIELDS = [
  'firstName',
  'lastName',
  'email',
  'dob',
  'createdAt',
] as const;
const SORT_ORDERS = ['asc', 'desc'] as const;

export class ListPatientsDto {
  @PlainText(100)
  search = '';

  @IsIn(SORT_FIELDS)
  sortBy: (typeof SORT_FIELDS)[number] = 'lastName';

  @IsIn(SORT_ORDERS)
  sortOrder: (typeof SORT_ORDERS)[number] = 'asc';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100_000)
  page = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;
}
