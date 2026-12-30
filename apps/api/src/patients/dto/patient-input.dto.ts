import { Type } from 'class-transformer';
import {
  IsEmail,
  IsInt,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

import { NormalizeEmail, PhoneNumber, PlainText } from '../../common/fields.js';
import { IsBirthDate } from './is-birth-date.js';

const MAX_DATABASE_INTEGER = 2_147_483_647;

export class CreatePatientDto {
  @PlainText(100)
  @MinLength(1)
  firstName: string;

  @PlainText(100)
  @MinLength(1)
  lastName: string;

  @NormalizeEmail()
  @IsEmail()
  @MaxLength(254)
  email: string;

  @PhoneNumber()
  phoneNumber: string;

  @IsBirthDate()
  dob: string;
}

export class DeletePatientDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_DATABASE_INTEGER)
  version: number;
}

export class UpdatePatientDto extends CreatePatientDto {
  @IsInt()
  @Min(1)
  @Max(MAX_DATABASE_INTEGER)
  version: number;
}
