exports.up = (pgm) => {
  pgm.createIndex('users', 'id', { name: 'users_id_auth_idx' });
};
exports.down = (pgm) => {
  pgm.dropIndex('users', 'id', { name: 'users_id_auth_idx' });
};
