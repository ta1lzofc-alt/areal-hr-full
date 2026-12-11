/* eslint-disable camelcase */

/**
 * Начальная схема БД. Во всех таблицах используется мягкое удаление (deleted_at).
 */
exports.shorthands = undefined;

const softFieldsFor = (pgm) => ({
  created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
  updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
  deleted_at: { type: 'timestamptz' },
});

exports.up = (pgm) => {
  pgm.createType('user_role', ['admin', 'hr_manager']);
  pgm.createType('hr_operation_type', [
    'hire',
    'salary_change',
    'department_change',
    'dismissal',
  ]);
  pgm.createType('history_entity_type', [
    'organization',
    'department',
    'position',
    'employee',
    'hr_operation',
  ]);

  // Пользователи системы
  pgm.createTable('users', {
    id: 'id',
    last_name: { type: 'varchar(100)', notNull: true },
    first_name: { type: 'varchar(100)', notNull: true },
    middle_name: { type: 'varchar(100)' },
    login: { type: 'varchar(100)', notNull: true },
    password_hash: { type: 'text', notNull: true }, // Argon2id
    role: { type: 'user_role', notNull: true },
    ...softFieldsFor(pgm),
  });
  pgm.createIndex('users', 'login', {
    unique: true,
    where: 'deleted_at IS NULL',
    name: 'users_login_unique_active',
  });

  // Организации
  pgm.createTable('organizations', {
    id: 'id',
    name: { type: 'varchar(255)', notNull: true },
    comment: { type: 'text' },
    ...softFieldsFor(pgm),
  });

  // Отделы (вложенная структура через parent_id)
  pgm.createTable('departments', {
    id: 'id',
    organization_id: {
      type: 'integer',
      notNull: true,
      references: 'organizations',
      onDelete: 'RESTRICT',
    },
    parent_id: { type: 'integer', references: 'departments', onDelete: 'RESTRICT' },
    name: { type: 'varchar(255)', notNull: true },
    comment: { type: 'text' },
    ...softFieldsFor(pgm),
  });
  pgm.createIndex('departments', 'organization_id');
  pgm.createIndex('departments', 'parent_id');

  // Должности
  pgm.createTable('positions', {
    id: 'id',
    name: { type: 'varchar(255)', notNull: true },
    ...softFieldsFor(pgm),
  });

  // Сотрудники
  pgm.createTable('employees', {
    id: 'id',
    last_name: { type: 'varchar(100)', notNull: true },
    first_name: { type: 'varchar(100)', notNull: true },
    middle_name: { type: 'varchar(100)' },
    birth_date: { type: 'date', notNull: true },
    passport_series: { type: 'varchar(10)', notNull: true },
    passport_number: { type: 'varchar(10)', notNull: true },
    passport_issue_date: { type: 'date', notNull: true },
    passport_department_code: { type: 'varchar(10)', notNull: true },
    passport_issued_by: { type: 'text', notNull: true },
    address_region: { type: 'varchar(150)', notNull: true },
    address_locality: { type: 'varchar(150)', notNull: true },
    address_street: { type: 'varchar(150)', notNull: true },
    address_house: { type: 'varchar(20)', notNull: true },
    address_building: { type: 'varchar(20)' },
    address_apartment: { type: 'varchar(20)' },
    ...softFieldsFor(pgm),
  });

  // Файлы (сканы паспорта: у сотрудника их может быть несколько)
  pgm.createTable('files', {
    id: 'id',
    employee_id: {
      type: 'integer',
      notNull: true,
      references: 'employees',
      onDelete: 'RESTRICT',
    },
    name: { type: 'varchar(255)', notNull: true },
    file_path: { type: 'text', notNull: true },
    ...softFieldsFor(pgm),
  });
  pgm.createIndex('files', 'employee_id');

  // Кадровые операции
  pgm.createTable('hr_operations', {
    id: 'id',
    employee_id: {
      type: 'integer',
      notNull: true,
      references: 'employees',
      onDelete: 'RESTRICT',
    },
    type: { type: 'hr_operation_type', notNull: true },
    department_id: { type: 'integer', references: 'departments', onDelete: 'RESTRICT' },
    position_id: { type: 'integer', references: 'positions', onDelete: 'RESTRICT' },
    salary: { type: 'numeric(12,2)' },
    created_by: { type: 'integer', references: 'users', onDelete: 'RESTRICT' },
    ...softFieldsFor(pgm),
  });
  pgm.createIndex('hr_operations', 'employee_id');

  // История изменений
  pgm.createTable('change_history', {
    id: 'id',
    changed_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
    user_id: { type: 'integer', references: 'users', onDelete: 'RESTRICT' },
    entity_type: { type: 'history_entity_type', notNull: true },
    entity_id: { type: 'integer', notNull: true },
    changed_fields: { type: 'jsonb', notNull: true, default: '{}' },
  });
  pgm.createIndex('change_history', ['entity_type', 'entity_id']);
};

exports.down = (pgm) => {
  pgm.dropTable('change_history');
  pgm.dropTable('hr_operations');
  pgm.dropTable('files');
  pgm.dropTable('employees');
  pgm.dropTable('positions');
  pgm.dropTable('departments');
  pgm.dropTable('organizations');
  pgm.dropTable('users');
  pgm.dropType('history_entity_type');
  pgm.dropType('hr_operation_type');
  pgm.dropType('user_role');
};
