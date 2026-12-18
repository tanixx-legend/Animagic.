# ANIMAGIC Video Generation API (starter)

A server-side Node.js API scaffold connecting ANIMAGIC to Runway's text-to-video API.

## Important scope

This is a runnable integration starter, not a deployed service and not a complete 15-minute renderer. It creates one provider task per scene and tracks task results in process memory. Provider model duration limits vary; split a 15-minute screenplay into many short scenes and validate each requested duration against the selected model. Generated provider URLs may expire: production must download each output to owned object storage immediately.

## Requirements

- Node.js 20+
- A Runway Dev account and API key
- A database, durable queue/worker, and object storage for production

## Run locally

```bash
npm install
cp .env.example .env
# Add your key to .env
npm run dev
```

The API listens on `http://localhost:8080`.

## Create a job

```bash
curl -X POST http://localhost:8080/api/video-jobs \
  -H 'Content-Type: application/json' \
  -d '{
    "projectId": "story-001",
    "style": "cinematic realistic animation",
    "scenes": [
      {
        "prompt": "Wide establishing shot of a rain-soaked city street at dusk, empty buses, distant emergency lights.",
        "durationSeconds": 5,
        "aspectRatio": "1280:720"
      },
      {
        "prompt": "Close-up of a tired survivor listening to a crackling handheld radio in a dim shop.",
        "durationSeconds": 5,
        "aspectRatio": "1280:720"
      }
    ]
  }'
```

The response returns a job ID. Poll:

```bash
curl http://localhost:8080/api/video-jobs/JOB_ID
curl http://localhost:8080/api/video-jobs/JOB_ID/scenes
```

Retry failed scenes:

```bash
curl -X POST http://localhost:8080/api/video-jobs/JOB_ID/retry
```

## Connect the Story Engine

Map each screenplay scene to:
- `prompt`: visual action, setting, camera, lighting, motion, character details
- `durationSeconds`: duration supported by the selected provider model
- `aspectRatio`: output orientation

Keep a canonical character bible and inject the relevant character descriptions into every scene prompt. Use reference-image or image-to-video endpoints when the chosen model supports them.

## Before production

1. Replace in-memory `Map` storage with PostgreSQL.
2. Move generation into a durable queue such as BullMQ + Redis.
3. Add user authentication, project ownership, quotas, rate limits and billing checks.
4. Restrict CORS to the actual web app origins; use authenticated Android sessions.
5. Add webhook signature validation if using provider callbacks.
6. Download provider output URLs immediately into S3-compatible object storage; do not expose temporary provider URLs as permanent assets.
7. Add a media worker (FFmpeg) to concatenate clips, normalize audio, mix dubbing/music, and burn or mux subtitles.
8. Add idempotency keys, exponential backoff, cancellation, usage metering and cost limits.
9. Store provider keys only in server secrets; never in browser/mobile bundles.
10. Validate current model names, duration constraints, aspect ratios and pricing against provider docs before launch.

## API routes

- `GET /health`
- `POST /api/video-jobs`
- `GET /api/video-jobs/:id`
- `GET /api/video-jobs/:id/scenes`
- `POST /api/video-jobs/:id/retry`

## Provider documentation

- Runway API reference: https://docs.dev.runwayml.com/api/
- Runway getting started: https://docs.dev.runwayml.com/guides/using-the-api/
