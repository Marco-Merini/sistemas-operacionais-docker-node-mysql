const express = require("express");
const mysql = require("mysql2/promise");
const os = require("os");

const app = express();
const port = Number(process.env.PORT || 3000);
const aluno = process.env.ALUNO || "Seu Nome";

const dbConfig = {
  host: process.env.DB_HOST || "mysql",
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME || "so_db",
  user: process.env.DB_USER || "appuser",
  password: process.env.DB_PASSWORD || "app_password",
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0
};

const pool = mysql.createPool(dbConfig);

let databaseStatus = {
  connected: false,
  message: "Banco de dados ainda nao verificado"
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function checkDatabaseConnection(retries = 10, delayMs = 2000) {
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      const [rows] = await pool.query("SELECT 1 AS ok");

      databaseStatus = {
        connected: rows[0].ok === 1,
        message: "MySQL conectado com sucesso",
        checkedAt: new Date().toISOString()
      };

      console.log(databaseStatus.message);
      return;
    } catch (error) {
      databaseStatus = {
        connected: false,
        message: error.message,
        checkedAt: new Date().toISOString()
      };

      console.error(`Tentativa ${attempt}/${retries} de conexao com MySQL falhou: ${error.message}`);

      if (attempt < retries) {
        await sleep(delayMs);
      }
    }
  }
}

app.get("/", (request, response) => {
  response.json({
    disciplina: "Sistemas Operacionais",
    aluno,
    hostname: os.hostname(),
    plataforma: os.platform(),
    arquitetura: os.arch()
  });
});

app.get("/info", (request, response) => {
  response.json({
    pid: process.pid,
    uptime: process.uptime(),
    cpus: os.cpus().length
  });
});

app.get("/db", async (request, response) => {
  try {
    const [rows] = await pool.query("SELECT DATABASE() AS databaseName, NOW() AS serverTime");

    databaseStatus = {
      connected: true,
      message: "MySQL conectado com sucesso",
      checkedAt: new Date().toISOString()
    };

    response.json({
      ...databaseStatus,
      database: rows[0].databaseName,
      serverTime: rows[0].serverTime
    });
  } catch (error) {
    databaseStatus = {
      connected: false,
      message: error.message,
      checkedAt: new Date().toISOString()
    };

    response.status(503).json(databaseStatus);
  }
});

const server = app.listen(port, "0.0.0.0", () => {
  console.log(`Aplicacao Node.js iniciada na porta ${port}`);
  console.log(`Aluno configurado: ${aluno}`);
});

checkDatabaseConnection();

async function shutdown(signal) {
  console.log(`Recebido ${signal}. Encerrando aplicacao...`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
