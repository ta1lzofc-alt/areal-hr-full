import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { RolesGuard } from './roles.guard';
@Module({ controllers: [AuthController], providers: [AuthService, RolesGuard, { provide: 'JWT_STRATEGY', useValue: true }] })
export class AuthModule {}
