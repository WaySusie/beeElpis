module.exports = app => {
  const { db: dbconfig } = app.config;

  if (!dbconfig) {
    return;
  }

  return require('knex')(dbconfig);
};
