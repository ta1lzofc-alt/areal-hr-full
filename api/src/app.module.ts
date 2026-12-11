import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { DepartmentsModule } from './departments/departments.module';
import { PositionsModule } from './positions/positions.module';
import { EmployeesModule } from './employees/employees.module';
import { FilesModule } from './files/files.module';
import { HrOperationsModule } from './hr-operations/hr-operations.module';
import { HistoryModule } from './history/history.module';

@Module({
  imports: [
    DatabaseModule,
    OrganizationsModule,
    DepartmentsModule,
    PositionsModule,
    EmployeesModule,
    FilesModule,
    HrOperationsModule,
    HistoryModule,
  ],
})
export class AppModule {}
