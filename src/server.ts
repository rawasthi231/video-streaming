import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";
import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";
import fs from "fs";
import { ENV, CONSTANTS } from "./infrastructure/config/env";
import { createAuthRoutes } from "./api/routes/auth.routes";

// Import infrastructure services
import { PostgresDatabaseService } from "./infrastructure/adapters/postgres.adapter";
import { RedisCacheService, InMemoryCacheService } from "./infrastructure/adapters/cache.adapter";
import { WinstonLogger } from "./infrastructure/adapters/logger.adapter";

// Import application bootstrap
import { ApplicationBootstrap } from "./application/bootstrap";

// Setup logger
const logger = new WinstonLogger({
  level: ENV.LOG_LEVEL || 'info',
  service: 'video-streaming-api',
  format: 'json',
});

// Create Express application
const app = express();

// Ensure required directories exist
async function ensureDirectories(): Promise<void> {
  const dirs = ["logs"];

  for (const dir of dirs) {
    try {
      await fs.promises.mkdir(dir, { recursive: true });
    } catch (error) {
      logger.error(`Failed to create directory: ${dir}`, { error });
    }
  }
}

// Security middleware
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        "default-src": ["'self'"],
        "script-src": ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
        "worker-src": ["'self'", "blob:"],
        "style-src": [
          "'self'",
          "'unsafe-inline'",
          "https://fonts.googleapis.com",
        ],
        "font-src": ["'self'", "https://fonts.gstatic.com"],
        "img-src": ["'self'", "data:", "blob:"],
        "media-src": ["'self'", "blob:"],
        "connect-src": ["'self'"],
      },
    },
    frameguard: { action: "deny" },
  })
);

// CORS configuration
app.use(
  cors({
    origin: CONSTANTS.CORS_ORIGINS,
    credentials: true,
    optionsSuccessStatus: 200,
  })
);

// Rate limiting
const limiter = rateLimit({
  windowMs: ENV.RATE_LIMIT_WINDOW_MS,
  max: ENV.RATE_LIMIT_MAX_REQUESTS,
  message: {
    success: false,
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many requests from this IP, please try again later.",
    },
    meta: {
      timestamp: new Date().toISOString(),
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Cookie parsing middleware
app.use(cookieParser(ENV.COOKIE_SECRET));

// Request ID middleware
app.use((req, res, next) => {
  req.headers["x-request-id"] =
    req.headers["x-request-id"] ||
    `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  next();
});

// Swagger API documentation
const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Video Streaming Autoscale Demo API",
      version: "2.0.0",
      description: "A modular monolith video streaming service with Kubernetes HPA autoscaling",
      contact: {
        name: "Raghvendra Awasthi",
      },
    },
    servers: [
      {
        url: `http://localhost:${ENV.PORT}`,
        description: "Development server",
      },
      {
        url: "http://localhost:30080",
        description: "Kubernetes NodePort service",
      },
      {
        url: "http://localhost:8082",
        description: "Kubernetes NodePort service",
      },
    ],
  },
  apis: ["./src/api/routes/*.ts"],
};

const specs = swaggerJsdoc(swaggerOptions);
// Serve the OpenAPI JSON explicitly to avoid proxy/port issues
app.get("/docs/openapi.json", (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.send(specs);
});

// Configure Swagger UI to fetch the spec from the same-origin JSON endpoint
app.use(
  "/docs",
  swaggerUi.serve,
  swaggerUi.setup(undefined, {
    swaggerUrl: "/docs/openapi.json",
    explorer: true,
  })
);

// Initialize database and cache
let db;
let cache;

if (ENV.NODE_ENV === 'production') {
  db = new PostgresDatabaseService({
    host: ENV.DB_HOST,
    port: ENV.DB_PORT,
    user: ENV.DB_USER,
    password: ENV.DB_PASSWORD,
    database: ENV.DB_NAME,
  });
  
  cache = new RedisCacheService({
    host: ENV.REDIS_HOST,
    port: ENV.REDIS_PORT,
    password: ENV.REDIS_PASSWORD,
  });
} else {
  // Use in-memory implementations for development
  db = new PostgresDatabaseService({
    host: ENV.DB_HOST,
    port: ENV.DB_PORT,
    user: ENV.DB_USER,
    password: ENV.DB_PASSWORD,
    database: ENV.DB_NAME,
  });
  
  cache = new InMemoryCacheService();
}

// Initialize application bootstrap
const bootstrap = new ApplicationBootstrap(logger, db, cache);

// Initialize API routes
const authRoutes = createAuthRoutes(
  bootstrap.getAuthController(),
  bootstrap.getAuthMiddleware()
);

// API routes
app.use(CONSTANTS.API_PREFIX + "/auth", authRoutes);

// Simple API status endpoint
app.get("/", (req, res) => {
  res.json({
    service: "Video Streaming API",
    version: "2.0.0",
    status: "active",
    description: "Modular monolith video streaming platform API",
    endpoints: {
      docs: "/docs",
      health: "/health",
      auth: CONSTANTS.API_PREFIX + "/auth",
    },
    externalServices: {
      videoProcessing: ENV.VIDEO_PROCESSOR_URL || "Not configured",
      frontend: "Separate React application"
    },
    timestamp: new Date().toISOString()
  });
});

// Health check endpoint
app.get("/health", async (req, res) => {
  try {
    const dbHealthy = await db.healthCheck();
    const cacheHealthy = await cache.healthCheck();
    
    if (dbHealthy && cacheHealthy) {
      res.status(200).json({
        status: "healthy",
        services: {
          database: "connected",
          cache: "connected",
        },
        timestamp: new Date().toISOString()
      });
    } else {
      res.status(503).json({
        status: "unhealthy",
        services: {
          database: dbHealthy ? "connected" : "disconnected",
          cache: cacheHealthy ? "connected" : "disconnected",
        },
        timestamp: new Date().toISOString()
      });
    }
  } catch (error) {
    logger.error("Health check failed:", { error: error instanceof Error ? error : String(error) });
    res.status(500).json({
      status: "error",
      message: "Failed to check service health",
      timestamp: new Date().toISOString()
    });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: `Route ${req.method} ${req.originalUrl} not found`,
    },
    meta: {
      timestamp: new Date().toISOString(),
    },
  });
});

// Global error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error("Unhandled error:", { error: err, path: req.path });
  
  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected error occurred",
    },
    meta: {
      timestamp: new Date().toISOString(),
    },
  });
});

// Start server
async function startServer(): Promise<void> {
  try {
    // Ensure directories exist
    await ensureDirectories();
    
    // Initialize database connections
    await bootstrap.initializeDatabases();

    // Start HTTP server
    const server = app.listen(ENV.PORT, () => {
      logger.info("Server started successfully", {
        port: ENV.PORT,
        environment: ENV.NODE_ENV,
        pid: process.pid,
        endpoints: {
          api: `http://localhost:${ENV.PORT}${CONSTANTS.API_PREFIX}`,
          docs: `http://localhost:${ENV.PORT}/docs`,
          health: `http://localhost:${ENV.PORT}/health`,
        },
      });
    });

    // Graceful shutdown
    const gracefulShutdown = async (signal: string) => {
      logger.info(`Received ${signal}, starting graceful shutdown...`);

      server.close(async (err) => {
        if (err) {
          logger.error("Error during server shutdown", { error: err });
          process.exit(1);
        }

        try {
          // Close database connections
          await bootstrap.shutdown();
        } catch (dbError) {
          logger.error("Error closing database connections", { error: dbError });
        }

        logger.info("Server shut down successfully");
        process.exit(0);
      });
    };

    process.on("SIGINT", () => gracefulShutdown("SIGINT"));
    process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

    // Handle uncaught exceptions
    process.on("uncaughtException", (error) => {
      logger.error("Uncaught exception", { error });
      process.exit(1);
    });

    process.on("unhandledRejection", (reason, promise) => {
      logger.error("Unhandled rejection", { reason, promise });
      process.exit(1);
    });
  } catch (error) {
    logger.error("Failed to start server", { error });
    process.exit(1);
  }
}

// Start the server if this file is run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  startServer();
}

export { app };
