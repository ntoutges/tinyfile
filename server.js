import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import cors from "cors";
import http from "http";
import os from "os";
import { Server } from "socket.io";

const app = express();
app.use(cors()); // Disable CORS protections
app.use("/file", express.static("uploads"));
app.use("/", express.static("dist"));

const server = http.createServer(app);
const io = new Server(server);

const PORT = 3000;
let url = "127.0.0.1";
if (process.argv.includes("--host")) {
    url = "0.0.0.0";
} else {
    // Hint!
    console.log("  ➜  Network: use --host to expose");
}

// Ensure upload directory exists
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// Configure multer storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        // const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9) + "-";
        const uniquePrefix = "";
        cb(null, uniquePrefix + file.originalname);
    },
});

const upload = multer({ storage });

// Example endpoint for file upload
app.post("/api/upload", upload.single("file"), (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    io.emit("file:new", req.file.originalname);

    res.json({
        message: "File uploaded successfully",
        filename: req.file.filename,
        path: `/uploads/${req.file.filename}`,
    });
});

app.get("/api/files", (req, res) => {
    fs.readdir(uploadDir, (err, files) => {
        res.send(JSON.stringify(Array.from(files)));
    });
});

// Serve uploaded files statically
app.use("/uploads", express.static(uploadDir));

io.on("connection", (socket) => {
    console.log(`[${socket.id}]: CONNECTED`);
    socket.on("disconnect", () => console.log(`[${socket.id}]: DISCONNECTED`));
});

// Start the server
server.listen(PORT, url, () => {
    const ips = getLocalIPs();
    if (url !== "0.0.0.0" || ips.length === 0) {
        console.log(`Access the server at: http://localhost:${PORT}`);
    } else {
        console.log("Server accessible at:");
        console.log(`  http://localhost:${PORT}`);
        ips.forEach((ip) => console.log(`  http://${ip}:${PORT}`));
    }
});

// Helper function to get all IPv4 addresses
function getLocalIPs() {
    const interfaces = os.networkInterfaces();
    const ips = [];

    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === "IPv4" && !iface.internal) {
                ips.push(iface.address);
            }
        }
    }

    return ips;
}
