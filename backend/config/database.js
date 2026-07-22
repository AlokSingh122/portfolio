/**
 * Database Configuration
 * Uses Sequelize ORM with MySQL (Amazon RDS compatible)
 * Reads credentials from environment variables for security
 */
console.log("DB_HOST:", process.env.DB_HOST);
console.log("DB_NAME:", process.env.DB_NAME);

console.log({
  user: process.env.DB_USER,
  passwordLength: process.env.DB_PASSWORD?.length
});

const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME || 'cloud_portfolio',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    dialect: 'mysql',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: 10,          // max connections in pool
      min: 0,
      acquire: 30000,   // max ms to try getting connection before throwing error
      idle: 10000       // ms connection can be idle before release
    },
    define: {
      timestamps: true,      // auto add createdAt / updatedAt
      underscored: true,     // snake_case column names
      charset: 'utf8mb4',
      collate: 'utf8mb4_unicode_ci'
    },
    dialectOptions: {
      // Required for Amazon RDS SSL connections in production
      ...(process.env.NODE_ENV === 'production' && {
        ssl: {
          require: true,
          rejectUnauthorized: false
        }
      })
    }
  }
);

/**
 * Test DB connection on startup
 */
const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ MySQL Database connected successfully');
  } catch (error) {
    console.warn('⚠️ Database connection failed:', error.message);
    throw error;
  }
};

module.exports = { sequelize, connectDB };
