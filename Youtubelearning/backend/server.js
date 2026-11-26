// Polyfill global File for Node environments prior to v20 (required by undici / @google/genai)
if (typeof globalThis.File === "undefined") {
  try {
    const { File } = require("node:buffer");
    if (File) globalThis.File = File;
  } catch (e) {
    // fallback
  }
}

require("dotenv").config();
const dns = require("dns");
if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder("ipv4first");
}
const mongoose = require("mongoose");
const http = require("http");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const env = require("./config/env");
const { createAdapter } = require("@socket.io/redis-adapter");
const { createClient } = require("redis");
const createApp = require("./app");
const Message = require("./models/Message");
const { initCron } = require("./cron/syncActivity");
const { isAllowedOrigin } = require("./config/cors");

env.validateStartupEnv();

const app = createApp();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      callback(null, isAllowedOrigin(origin));
    },
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ["websocket"],
});

if (env.REDIS_URL) {
  const pubClient = createClient({ url: env.REDIS_URL });
  const subClient = pubClient.duplicate();

  Promise.all([pubClient.connect(), subClient.connect()]).then(() => {
    io.adapter(createAdapter(pubClient, subClient));
    console.log("Redis adapter connected");
  }).catch((err) => {
    console.error("Redis adapter connection error:", err);
  });
}

// Store online users: Map<userId, socketId>
const onlineUsers = new Map();

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) {
    console.error("[Socket Middleware] Connection rejected: Missing token");
    return next(new Error("Authentication error: Token missing"));
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    // Force ID to string to avoid Map mismatch (Object vs String)
    const rawId = decoded.id || decoded._id || decoded.userId;
    socket.userId = String(rawId);
    next();
  } catch (err) {
    console.error("Socket authentication error:", err.message);
    return next(new Error("Authentication error: Invalid token"));
  }
});

io.on("connection", (socket) => {
  const userId = String(socket.userId);
  console.log(`[Socket] User joined: ${userId} (Socket: ${socket.id})`);
  
  // Update with the latest socket ID for this user
  onlineUsers.set(userId, socket.id);
  
  const onlineIds = Array.from(onlineUsers.keys());
  io.emit("onlineUsers", onlineIds);
  console.log("[Socket] Current online count:", onlineIds.length);

  socket.on("sendMessage", async ({ receiverId, message }) => {
    try {
      const receiverIdStr = String(receiverId || "").trim();
      const senderIdStr = String(socket.userId || "").trim();
      const text = String(message || "").trim();

      if (!receiverIdStr || !text) return;

      // Duplicate guard: prevent saving identical message within 2.5 seconds
      const recent = await Message.findOne({
        sender: senderIdStr,
        receiver: receiverIdStr,
        content: text,
        createdAt: { $gte: new Date(Date.now() - 2500) },
      }).lean();

      if (recent) {
        console.log(`[Socket] Duplicate message suppressed: "${text}"`);
        const messageData = {
          ...recent,
          _id: String(recent._id),
          sender: String(recent.sender),
          receiver: String(recent.receiver),
          content: recent.content,
          message: recent.content,
        };
        socket.emit("newMessage", messageData);
        return;
      }

      const newMessage = await Message.create({
        sender: senderIdStr,
        receiver: receiverIdStr,
        content: text,
      });

      console.log(`[Message] ${senderIdStr} -> ${receiverIdStr}: "${text}"`);

      const messageData = {
        ...newMessage.toObject(),
        _id: String(newMessage._id),
        sender: senderIdStr,
        receiver: receiverIdStr,
        content: text,
        message: text,
      };

      const receiverSocketId = onlineUsers.get(receiverIdStr);

      if (receiverSocketId && receiverSocketId !== socket.id) {
        io.to(receiverSocketId).emit("newMessage", messageData);
        console.log(`[Socket] Delivered to receiver socket: ${receiverSocketId}`);
      } else if (!receiverSocketId) {
        console.log(`[Socket] Receiver ${receiverIdStr} is OFFLINE.`);
      }

      // Send to sender so their UI updates
      socket.emit("newMessage", messageData);
    } catch (err) {
      console.error("[Socket] Message error:", err);
    }
  });

  socket.on("typing", (data) => {
    const { senderId, receiverId } = data || {};
    const receiverSocketId = onlineUsers.get(String(receiverId));
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("user-typing", { userId: String(senderId) });
    }
  });

  socket.on("stop-typing", (data) => {
    const { senderId, receiverId } = data || {};
    const receiverSocketId = onlineUsers.get(String(receiverId));
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("user-stop-typing", { userId: String(senderId) });
    }
  });

  socket.on("disconnect", () => {
    onlineUsers.delete(socket.userId);
    io.emit("onlineUsers", Array.from(onlineUsers.keys()));
    console.log("User disconnected:", socket.userId, "Remaining online:", onlineUsers.size);
  });
});


app.set("io", io);
app.set("onlineUsers", onlineUsers);

// Initialize Cron Jobs
initCron(io);

console.log("Configuration validated");

async function startServer() {
  const PORT = process.env.PORT || env.PORT || 5000;

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT} (0.0.0.0)`);
  });

  // Dual listener so requests on both 5000 and 8080 succeed regardless of Railway config
  const altPort = Number(PORT) === 5000 ? 8080 : 5000;
  try {
    const altServer = http.createServer(app);
    altServer.listen(altPort, "0.0.0.0", () => {
      console.log(`Secondary listener running on port ${altPort} (0.0.0.0)`);
    });
    altServer.on("error", () => {});
  } catch (e) {}

  try {
    if (env.DATABASE_PROVIDER === "mongo") {
      console.log("Connecting to MongoDB...");
      await mongoose.connect(env.MONGO_URI, {
        serverSelectionTimeoutMS: 10000,
      });
      console.log("MongoDB connected successfully");
    } else {
      console.log("MongoDB skipped because DATABASE_PROVIDER=supabase");
    }
  } catch (error) {
    console.error("MongoDB connection warning:", error.message);
  }
}

startServer();

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down gracefully...`);

  server.close(async () => {
    try {
      if (env.DATABASE_PROVIDER === "mongo") {
        await mongoose.connection.close(false);
        console.log("MongoDB connection closed");
      }
      process.exit(0);
    } catch (error) {
      console.error("Shutdown error:", error.message);
      process.exit(1);
    }
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
