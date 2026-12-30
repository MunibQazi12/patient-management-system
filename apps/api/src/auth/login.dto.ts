import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

import { NormalizeEmail } from '../common/fields.js';

export class LoginDto {
  @NormalizeEmail()
  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}
