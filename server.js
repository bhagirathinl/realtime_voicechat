import express from "express";
import dotenv from "dotenv";
import tools from "./tools.js";
import { executeToolCall } from "./toolExecutor.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files
app.use(express.static('public'));

// Parse raw SDP payloads posted from the browser
app.use(express.text({ type: ["application/sdp", "text/plain"] }));

// Parse JSON for tool execution endpoint
app.use(express.json());

const sessionConfig = JSON.stringify({
    type: "realtime",
    model: "gpt-realtime",
    audio: { output: { voice: "alloy" } },
    instructions: "You are a helpful AI assistant for task management. You can help users with projects, tasks, team members, and analytics. Be conversational and friendly. IMPORTANT: Always speak in English. Never respond in any other language.",
    tools: tools
});

// An endpoint which creates a Realtime API session.
app.post("/session", async (req, res) => {
    if (!process.env.OPENAI_API_KEY) {
        return res.status(500).json({ error: "OpenAI API key not configured" });
    }

    const fd = new FormData();
    fd.set("sdp", req.body);
    fd.set("session", sessionConfig);

    try {
        console.log("Creating new Realtime API session with tools...");
        const r = await fetch("https://api.openai.com/v1/realtime/calls", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
            },
            body: fd,
        });

        if (!r.ok) {
            const errorText = await r.text();
            console.error("OpenAI API error:", r.status, errorText);
            return res.status(r.status).send(errorText);
        }

        // Send back the SDP we received from the OpenAI REST API
        const sdp = await r.text();
        console.log("Session created successfully with", tools.length, "tools");
        res.send(sdp);
    } catch (error) {
        console.error("Session creation error:", error);
        res.status(500).json({ error: "Failed to create session" });
    }
});

// An endpoint to execute tool calls from the client
app.post("/execute-tool", async (req, res) => {
    try {
        const { functionCall } = req.body;
        console.log("Executing tool call:", functionCall.name);

        const result = await executeToolCall(functionCall);

        res.json(result);
    } catch (error) {
        console.error("Tool execution error:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
