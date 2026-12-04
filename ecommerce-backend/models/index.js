import { Sequelize } from 'sequelize';
import sqlJsAsSqlite3 from 'sql.js-as-sqlite3';
import fs from 'fs';

const isUsingRDS = process.env.RDS_HOSTNAME && process.env.RDS_USERNAME && process.env.RDS_PASSWORD;
const dbType = process.env.DB_TYPE || 'mysql';
const defaultPorts = {
  mysql: 3306,
  postgres: 5432,
};
const defaultPort = defaultPorts[dbType];

export let sequelize;

if (isUsingRDS) {
  sequelize = new Sequelize({
    database: process.env.RDS_DB_NAME,
    username: process.env.RDS_USERNAME,
    password: process.env.RDS_PASSWORD,
    host: process.env.RDS_HOSTNAME,
    port: process.env.RDS_PORT || defaultPort,
    dialect: dbType,
    logging: false
  });
} else {
  sequelize = new Sequelize({
    dialect: 'sqlite',
    dialectModule: sqlJsAsSqlite3,
    logging: false
  });

  // Export sql.js only outside transactions. Exporting the database during a
  // transaction can invalidate the transaction connection before COMMIT.
  const persistOutsideTransaction = async (...args) => {
    const options = args[args.length - 1];
    if (options?.transaction) return;
    await saveDatabaseToFile();
  };

  sequelize.addHook('afterCreate', persistOutsideTransaction);
  sequelize.addHook('afterDestroy', persistOutsideTransaction);
  sequelize.addHook('afterUpdate', persistOutsideTransaction);
  sequelize.addHook('afterSave', persistOutsideTransaction);
  sequelize.addHook('afterUpsert', persistOutsideTransaction);
  sequelize.addHook('afterBulkCreate', persistOutsideTransaction);
  sequelize.addHook('afterBulkDestroy', persistOutsideTransaction);
  sequelize.addHook('afterBulkUpdate', persistOutsideTransaction);
}

export async function saveDatabaseToFile(connection = null) {
  const dbInstance = connection || await sequelize.connectionManager.getConnection();
  const binaryArray = dbInstance.database.export();
  const buffer = Buffer.from(binaryArray);
  fs.writeFileSync('database.sqlite', buffer);
}
