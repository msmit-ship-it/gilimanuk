import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import multer from "multer";
import session from "express-session";
import { parse } from "csv-parse/sync";

// Ensure directories exist
if (!fs.existsSync("./data")) fs.mkdirSync("./data");
if (!fs.existsSync("./data/uploads")) fs.mkdirSync("./data/uploads");

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(session({
    secret: "msm-parking-secret-key",
    resave: false,
    saveUninitialized: true,
    cookie: { 
        secure: false, // Set to true if using HTTPS
        maxAge: 3600000 // 1 hour
    }
}));

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "./data/uploads/");
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
        cb(null, "upload-" + uniqueSuffix + ".csv");
    }
});

const upload = multer({ storage: storage });

// Auth Middleware
const isAuthenticated = (req: any, res: any, next: any) => {
    if (req.session.user) {
        next();
    } else {
        res.status(401).json({ error: "Unauthorized" });
    }
};

const isAdmin = (req: any, res: any, next: any) => {
    if (req.session.user && req.session.user.role === "ADMIN") {
        next();
    } else {
        res.status(403).json({ error: "Forbidden" });
    }
};

// API Routes
app.post("/api/login", (req: any, res) => {
    const { username, password } = req.body;
    
    if (username === "MSM" && password === "321") {
        req.session.user = { username: "MSM", role: "ADMIN" };
        return res.json({ user: req.session.user });
    } else if (username === "BPD" && password === "321") {
        req.session.user = { username: "BPD", role: "VIEWER" };
        return res.json({ user: req.session.user });
    }
    
    res.status(401).json({ error: "Invalid credentials" });
});

app.post("/api/logout", (req: any, res) => {
    req.session.destroy(() => {
        res.json({ success: true });
    });
});

app.get("/api/me", (req: any, res) => {
    res.json({ user: req.session.user || null });
});

app.get("/api/data", isAuthenticated, (req, res) => {
    try {
        const filePath = "./data/current.csv";
        if (!fs.existsSync(filePath)) {
            return res.json({ data: [], lastUpdate: null });
        }

        const fileContent = fs.readFileSync(filePath, "utf-8");
        const records = parse(fileContent, {
            columns: true,
            skip_empty_lines: true,
            trim: true
        });

        const stats = fs.statSync(filePath);
        res.json({ data: records, lastUpdate: stats.mtime });
    } catch (error) {
        console.error("Error reading CSV:", error);
        res.status(500).json({ error: "Failed to read data" });
    }
});

app.post("/api/upload", isAuthenticated, isAdmin, upload.single("file"), (req: any, res) => {
    if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
    }

    try {
        // Copy to current.csv
        fs.copyFileSync(req.file.path, "./data/current.csv");
        res.json({ success: true, filename: req.file.filename });
    } catch (error) {
        console.error("Error processing upload:", error);
        res.status(500).json({ error: "Failed to process upload" });
    }
});

app.get("/api/download/settlement", isAuthenticated, (req: any, res) => {
    try {
        const filePath = "./data/current.csv";
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ error: "Data not found" });
        }

        const fileContent = fs.readFileSync(filePath, "utf-8");
        const records = parse(fileContent, {
            columns: true,
            skip_empty_lines: true,
            trim: true
        });

        const successfulSettlements = records.filter((r: any) => r.settlement_status.toLowerCase() === "sukses");
        
        if (successfulSettlements.length === 0) {
            return res.status(404).json({ error: "No successful settlements found" });
        }

        const headers = Object.keys(successfulSettlements[0]).join(",");
        const csvContent = [
            headers,
            ...successfulSettlements.map((r: any) => Object.values(r).join(","))
        ].join("\n");

        const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "");
        res.setHeader("Content-Type", "text/csv");
        res.setHeader("Content-Disposition", `attachment; filename=settlement_sukses_${dateStr}.csv`);
        res.send(csvContent);
    } catch (error) {
        console.error("Error generating download:", error);
        res.status(500).json({ error: "Failed to generate download" });
    }
});

async function startServer() {
    if (process.env.NODE_ENV !== "production") {
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: "spa",
        });
        app.use(vite.middlewares);
    } else {
        app.use(express.static("dist"));
        app.get("*", (req, res) => {
            res.sendFile(path.resolve("dist/index.html"));
        });
    }

    app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}

startServer();
