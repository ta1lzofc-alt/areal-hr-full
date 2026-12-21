/* eslint-disable camelcase */

/**
 * Фиксированная длина паспортных реквизитов сотрудника.
 */
exports.up = (pgm) => {
  pgm.alterColumn('employees', 'passport_series', {
    type: 'char(4)',
    notNull: true,
  });
  pgm.alterColumn('employees', 'passport_number', {
    type: 'char(6)',
    notNull: true,
  });
};

exports.down = (pgm) => {
  pgm.alterColumn('employees', 'passport_series', {
    type: 'varchar(10)',
    notNull: true,
  });
  pgm.alterColumn('employees', 'passport_number', {
    type: 'varchar(10)',
    notNull: true,
  });
};
