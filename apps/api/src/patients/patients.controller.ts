import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseInterceptors,
} from '@nestjs/common';

import { CurrentUser, Roles } from '../auth/auth.decorators.js';
import { ChaosInterceptor } from '../chaos/chaos.interceptor.js';
import type { AuthUser } from '../users/users.service.js';
import { ListPatientsDto } from './dto/list-patients.dto.js';
import type { PatientDto, PatientPageDto } from './dto/patient.dto.js';
import {
  CreatePatientDto,
  DeletePatientDto,
  UpdatePatientDto,
} from './dto/patient-input.dto.js';
import { PatientsService } from './patients.service.js';

@UseInterceptors(ChaosInterceptor)
@Controller('patients')
export class PatientsController {
  constructor(private readonly patients: PatientsService) {}

  @Get()
  list(@Query() query: ListPatientsDto): Promise<PatientPageDto> {
    return this.patients.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string): Promise<PatientDto> {
    return this.patients.get(id);
  }

  @Roles('admin')
  @Post()
  create(
    @CurrentUser() actor: AuthUser,
    @Body() input: CreatePatientDto,
  ): Promise<PatientDto> {
    return this.patients.create(actor, input);
  }

  @Roles('admin')
  @Put(':id')
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: UpdatePatientDto,
  ): Promise<PatientDto> {
    return this.patients.update(actor, id, input);
  }

  @Roles('admin')
  @Delete(':id')
  async remove(
    @CurrentUser() actor: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() { version }: DeletePatientDto,
  ): Promise<{ ok: true }> {
    await this.patients.remove(actor, id, version);
    return { ok: true };
  }
}
