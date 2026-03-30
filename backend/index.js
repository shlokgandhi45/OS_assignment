const express = require("express");
const cors = require("cors");
const { buildSimulator, simulateTranslation } = require("./simulator");

const app = express();
const simulatorState = buildSimulator(8);

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

app.post("/simulate", (req, res) => {
  try {
    const result = simulateTranslation(simulatorState, req.body ?? {});
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message || "Invalid payload" });
  }
});

const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
});

