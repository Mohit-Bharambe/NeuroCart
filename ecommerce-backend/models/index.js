import { Sequelize } from 'sequelize';
import sqlJsAsSqlite3 from 'sql.js-as-sqlite3';
import fs from 'fs';

const hasLegacyDatabaseConfig = (env) =>
  Boolean(env.RDS_HOSTNAME && env.RDS_USERNAME && env.RDS_PASSWORD);

export function getDatabaseMode(env = process.env) {
  if (env.DATABASE_URL) return 'url';
  if (hasLegacyDatabaseConfig(env)) return 'rds';
  if (env.NODE_ENV === 'production') {
    throw new Error(
      'DATABASE_URL (recommended) or RDS_HOSTNAME/RDS_USERNAME/RDS_PASSWORD must be configured in production'
    );
  }
  return 'sqlite';
}

export let sequelize;

const databaseMode = getDatabaseMode();

if (databaseMode === 'url') {
  const databaseUrl = process.env.DATABASE_URL;
  const inferredDialect = databaseUrl.startsWith('mysql://') ? 'mysql' : 'postgres';
  const dialect = process.env.DB_TYPE || inferredDialect;

  sequelize = new Sequelize(databaseUrl, {
    dialect,
    logging: false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  });
} else if (databaseMode === 'rds') {
  const dbType = process.env.DB_TYPE || 'mysql';
  const defaultPorts = { mysql: 3306, postgres: 5432 };

  sequelize = new Sequelize({
    database: process.env.RDS_DB_NAME,
    username: process.env.RDS_USERNAME,
    password: process.env.RDS_PASSWORD,
    host: process.env.RDS_HOSTNAME,
    port: process.env.RDS_PORT || defaultPorts[dbType],
    dialect: dbType,
    logging: false,
    pool: { max: 5, min: 0, acquire: 30000, idle: 10000 }
  });
} else {
  // Local development and tests only. Production must use a managed database.
  sequelize = new Sequelize({
    dialect: 'sqlite',
    dialectModule: sqlJsAsSqlite3,
    logging: false
  });

  // Export sql.js only outside transactions. Exporting during a transaction can
  // invalidate the transaction connection before COMMIT.
  const persistOutsideTransaction = async (...args) => {
    const options = args[args.length - 1];
    // Tests use a fresh in-memory sql.js database and must never write database.sqlite.
    if (process.env.NODE_ENV === 'test' || options?.transaction) return;
    await saveDatabaseToFile();
  };

  // Tests use a fresh in-memory SQL.js database per Node test process. Never
  // export test fixtures to the development database.sqlite file.
  if (process.env.NODE_ENV !== 'test') {
    sequelize.addHook('afterCreate', persistOutsideTransaction);
    sequelize.addHook('afterDestroy', persistOutsideTransaction);
    sequelize.addHook('afterUpdate', persistOutsideTransaction);
    sequelize.addHook('afterSave', persistOutsideTransaction);
    sequelize.addHook('afterUpsert', persistOutsideTransaction);
    sequelize.addHook('afterBulkCreate', persistOutsideTransaction);
    sequelize.addHook('afterBulkDestroy', persistOutsideTransaction);
    sequelize.addHook('afterBulkUpdate', persistOutsideTransaction);
  }
}

export async function saveDatabaseToFile(connection = null) {
  if (databaseMode !== 'sqlite' || process.env.NODE_ENV === 'test') return;
  const dbInstance = connection || await sequelize.connectionManager.getConnection();
  const binaryArray = dbInstance.database.export();
  fs.writeFileSync('database.sqlite', Buffer.from(binaryArray));
}
