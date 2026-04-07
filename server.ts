import express from "express";
import { createServer as createViteServer } from "vite";
import { WebSocketServer, WebSocket } from "ws";
import { createServer } from "http";
import fs from "fs";

async function startServer() {
  const app = express();
  const server = createServer(app);
  const wss = new WebSocketServer({ server, path: "/api/ws" });
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // File-based persistence for shared projects
  const PROJECTS_FILE = "./shared_projects.json";
  let sharedProjects: any[] = [];

  try {
    if (fs.existsSync(PROJECTS_FILE)) {
      const data = fs.readFileSync(PROJECTS_FILE, "utf-8");
      sharedProjects = JSON.parse(data);
      console.log(`Loaded ${sharedProjects.length} projects from disk`);
    }
  } catch (err) {
    console.error("Failed to load projects from disk:", err);
  }

  const saveProjectsToDisk = () => {
    try {
      fs.writeFileSync(PROJECTS_FILE, JSON.stringify(sharedProjects, null, 2));
    } catch (err) {
      console.error("Failed to save projects to disk:", err);
    }
  };

  // WebSocket connection handling
  wss.on("connection", (ws) => {
    console.log("New client connected. Total clients:", wss.clients.size);
    
    // Send initial state immediately
    ws.send(JSON.stringify({ type: "INIT", projects: sharedProjects }));

    ws.on("message", (message) => {
      try {
        const data = JSON.parse(message.toString());
        console.log("Received message type:", data.type);
        
        if (data.type === "SAVE_PROJECT") {
          const newProject = data.project;
          // Match by ID first, then by name as fallback
          const existingIndex = sharedProjects.findIndex(p => p.id === newProject.id || p.name === newProject.name);
          
          if (existingIndex >= 0) {
            console.log("Updating existing project:", newProject.name);
            sharedProjects[existingIndex] = { ...newProject };
          } else {
            console.log("Adding new project:", newProject.name);
            sharedProjects.push(newProject);
          }
          
          saveProjectsToDisk();
          
          // Broadcast to all clients
          const broadcastData = JSON.stringify({ type: "UPDATE_PROJECTS", projects: sharedProjects });
          wss.clients.forEach(client => {
            if (client.readyState === WebSocket.OPEN) {
              client.send(broadcastData);
            }
          });
        }

        if (data.type === "DELETE_PROJECT") {
          console.log("Deleting project ID:", data.id);
          // Filter by ID or Name as a fallback for robustness
          sharedProjects = sharedProjects.filter(p => p.id !== data.id && p.name !== data.name);
          saveProjectsToDisk();
          
          // Broadcast to all clients
          const broadcastData = JSON.stringify({ type: "UPDATE_PROJECTS", projects: sharedProjects });
          wss.clients.forEach(client => {
            if (client.readyState === WebSocket.OPEN) {
              client.send(broadcastData);
            }
          });
        }
      } catch (err) {
        console.error("Error processing message:", err);
      }
    });

    ws.on("close", () => console.log("Client disconnected. Remaining clients:", wss.clients.size));
  });

  // API routes
  app.get("/api/projects", (req, res) => {
    res.json(sharedProjects);
  });

  app.get("/api/framework-data", async (req, res) => {
    // The application has been disconnected from the Google Apps Script.
    // The frontend will now automatically fall back to using the local `constants.ts` file.
    console.log("Using local framework data from constants.ts instead of Google Apps Script.");
    res.json({ error: "Local mode active: using constants.ts", source: "proxy_error" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
    app.get("*", (req, res) => {
      res.sendFile("dist/index.html", { root: "." });
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
