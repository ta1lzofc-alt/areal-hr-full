import { Module } from '@nestjs/common';
import { ChangeHistoryController } from './change-history.controller';
@Module({controllers:[ChangeHistoryController]})
export class HistoryModule {}
