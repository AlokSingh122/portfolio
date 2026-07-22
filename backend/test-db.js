require('dotenv').config();

const mysql = require('mysql2/promise');

(async () => {
  try {
    console.log({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      database: process.env.DB_NAME,
      passwordLength: process.env.DB_PASSWORD.length
    });

    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    console.log("✅ Direct MySQL connection successful!");
    await connection.end();
  } catch (err) {
    console.error(err);
  }
})();