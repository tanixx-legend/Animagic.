import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { z } from "zod";
import RunwayML, { TaskFailedError } from "@runwayml/sdk";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createCharacter, getCharacter, listCharacters, deleteCharacter, buildContinuityPrompt } from "./continuity.js";
import { stitchClips } from "./stitch.js";
import fs from "node:fs";

const app = express();
app.use(helmet());
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173,http://127.0.0.1:5173").split(",").map(v => v.trim()).filter(Boolean);
app.use(cors({ origin(origin, callback) {
  if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
  return callback(new Error("Origin not allowed by CORS"));
} }));
app.use(express.json({ limit: "2mb" }));

if (!process.env.RUNWAYML_API_SECRET) {
  console.warn("RUNWAYML_API_SECRET is missing. Video generation will not work.");
}
const runway = process.env.RUNWAYML_API_SECRET ? new RunwayML({ apiKey: process.env.RUNWAYML_API_SECRET }) : null;

const jobs = new Map(); // Demo storage only; replace with PostgreSQL/Redis in production.

const SceneSchema = z.object({
  prompt: z.string().min(5).max(2000),
  durationSeconds: z.number().int().min(2).max(10).default(5),
  aspectRatio: z.enum(["1280:720", "720:1280", "1104:832", "832:1104", "960:960"]).default("1280:720")
});

const CreateJobSchema = z.object({
  projectId: z.string().min(1).max(128),
  style: z.string().max(100).optional(),
  scenes: z.array(SceneSchema).min(1).max(100)
});

const health = (_req, res) => res.json({ ok: true, service: "animagic-video-api", videoProviderConfigured: Boolean(runway) });
app.get("/health", health);
app.get("/api/health", health);

app.post("/api/video-jobs", async (req, res) => {
  const parsed = CreateJobSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid request", details: parsed.error.flatten() });
  if (!runway) return res.status(503).json({ error: "Video provider is not configured. Add RUNWAYML_API_SECRET on the server." });

  const { projectId, style, scenes } = parsed.data;
  const id = crypto.randomUUID();
  const job = {
    id, projectId, status: "queued", createdAt: new Date().toISOString(),
    scenes: scenes.map((scene, index) => ({
      index, prompt: scene.prompt, durationSeconds: scene.durationSeconds,
      aspectRatio: scene.aspectRatio, status: "queued", providerTaskId: null,
      videoUrl: null, error: null
    }))
  };
  jobs.set(id, job);
  res.status(202).json({ id, status: job.status, sceneCount: scenes.length, statusUrl: `/api/video-jobs/${id}` });

  // Process in background. Production should use a durable queue/worker.
  processJob(job, style).catch(err => {
    job.status = "failed";
    job.error = safeError(err);
  });
});

async function processJob(job, style) {
  job.status = "processing";
  for (const scene of job.scenes) {
    scene.status = "processing";
    try {
      const promptText = style ? `${style} animation style. ${scene.prompt}` : scene.prompt;
      const task = await runway.textToVideo.create({
        model: process.env.RUNWAY_MODEL || "seedance2_5",
        promptText,
        ratio: scene.aspectRatio,
        duration: scene.durationSeconds
      });
      scene.providerTaskId = task.id;
      const completed = await runway.tasks.retrieve(task.id).waitForTaskOutput({
        timeout: 30 * 60 * 1000
      });
      scene.videoUrl = completed.output?.[0] ?? null;
      if (!scene.videoUrl) throw new Error("Provider completed without a video URL");
      scene.status = "completed";
    } catch (err) {
      scene.status = "failed";
      scene.error = safeError(err);
    }
  }
  job.status = job.scenes.every(s => s.status === "completed") ? "completed" :
              job.scenes.some(s => s.status === "completed") ? "partial" : "failed";
  job.completedAt = new Date().toISOString();
}

function safeError(err) {
  if (err instanceof TaskFailedError) return "The video provider could not generate this scene.";
  return String(err?.message || "Unknown generation error").slice(0, 300);
}

app.get("/api/video-jobs/:id", (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job) return res.status(404).json({ error: "Job not found" });
  res.json({
    id: job.id, projectId: job.projectId, status: job.status,
    createdAt: job.createdAt, completedAt: job.completedAt,
    sceneCount: job.scenes.length,
    completedScenes: job.scenes.filter(s => s.status === "completed").length,
    failedScenes: job.scenes.filter(s => s.status === "failed").length,
    error: job.error
  });
});

app.get("/api/video-jobs/:id/scenes", (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job) return res.status(404).json({ error: "Job not found" });
  res.json({ id: job.id, scenes: job.scenes });
});

app.post("/api/video-jobs/:id/retry", async (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job) return res.status(404).json({ error: "Job not found" });
  if (job.status === "processing") return res.status(409).json({ error: "Job is already processing" });
  const failed = job.scenes.filter(s => s.status === "failed");
  if (!failed.length) return res.status(409).json({ error: "No failed scenes to retry" });
  res.status(202).json({ id: job.id, retrying: failed.length });
  job.status = "processing";
  for (const scene of failed) {
    scene.status = "queued";
    scene.error = null;
    try {
      scene.status = "processing";
      const task = await runway.textToVideo.create({
        model: process.env.RUNWAY_MODEL || "seedance2_5",
        promptText: scene.prompt,
        ratio: scene.aspectRatio,
        duration: scene.durationSeconds
      });
      scene.providerTaskId = task.id;
      const completed = await runway.tasks.retrieve(task.id).waitForTaskOutput({
        timeout: 30 * 60 * 1000
      });
      scene.videoUrl = completed.output?.[0] ?? null;
      if (!scene.videoUrl) throw new Error("Provider completed without a video URL");
      scene.status = "completed";
    } catch (err) {
      scene.status = "failed";
      scene.error = safeError(err);
    }
  }
  job.status = job.scenes.every(s => s.status === "completed") ? "completed" :
              job.scenes.some(s => s.status === "completed") ? "partial" : "failed";
});


// Persistent character continuity profile API (demo memory; configure a database for production).
app.get("/api/characters", (_req,res) => res.json({characters:listCharacters()}));
app.post("/api/characters", (req,res) => {
  try { const c=createCharacter(req.body||{}); res.status(201).json({character:c}); }
  catch(e) { res.status(400).json({error:e.message}); }
});
app.get("/api/characters/:id", (req,res) => {
  const character=getCharacter(req.params.id); if(!character) return res.status(404).json({error:"Character not found"});
  res.json({character});
});
app.delete("/api/characters/:id", (req,res) => deleteCharacter(req.params.id)?res.status(204).end():res.status(404).json({error:"Character not found"}));
app.post("/api/characters/:id/continuity-prompt", (req,res) => {
  const character=getCharacter(req.params.id); if(!character) return res.status(404).json({error:"Character not found"});
  res.json({prompt:buildContinuityPrompt(character,req.body||{}),voice:character.voice,referenceImageUrls:character.referenceImageUrls});
});

// One-click final assembly. Requires public HTTPS URLs returned by the video provider.
app.post("/api/stitch", async (req,res) => {
  const {clips,musicUrl,musicVolume,width,height,fps,outputName}=req.body||{};
  if(!Array.isArray(clips)||clips.length<1||clips.length>Number(process.env.MAX_STITCH_CLIPS||180) || clips.some(c=>!c||typeof c.url!=="string"))
    return res.status(400).json({error:"clips must contain 1–180 objects with a video url"});
  let result;
  try {
    result=await stitchClips({clips,musicUrl,musicVolume,width,height,fps,outputName});
    res.setHeader("Content-Type","video/mp4");
    res.setHeader("Content-Disposition",`attachment; filename="${String(result.filename).replace(/[^a-zA-Z0-9._-]/g,"_")}"`);
    res.setHeader("Cache-Control","no-store");
    const stream=fs.createReadStream(result.path);
    stream.on("error",()=>{if(!res.headersSent)res.status(500).end("Render read failed");});
    stream.on("close",()=>result.cleanup()); stream.pipe(res);
  } catch(e) { if(result?.cleanup) await result.cleanup(); res.status(422).json({error:String(e.message||"Stitch failed").slice(0,500)}); }
});

// Serve the built web app from the same service when client/dist exists.
const here = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(here, "../../client/dist");
app.use(express.static(clientDist));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api/") || req.path === "/health") return next();
  res.sendFile(path.join(clientDist, "index.html"), err => { if (err) next(); });
});

const port = Number(process.env.PORT || 8080);
app.listen(port, () => console.log(`ANIMAGIC AI Studio listening on :${port}`));
