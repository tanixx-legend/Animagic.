import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import crypto from "node:crypto";

const MAX_CLIP_BYTES = Number(process.env.MAX_CLIP_BYTES || 150_000_000);
const MAX_CLIPS = Number(process.env.MAX_STITCH_CLIPS || 180);
const ffmpeg = process.env.FFMPEG_PATH || "ffmpeg";

function run(args) {
  return new Promise((resolve,reject)=>{
    const p=spawn(ffmpeg,args,{stdio:["ignore","ignore","pipe"]}); let err="";
    p.stderr.on("data",d=>{err+=d.toString(); if(err.length>12000) err=err.slice(-12000);});
    p.on("error",reject); p.on("close",code=>code===0?resolve():reject(new Error(`FFmpeg exited ${code}: ${err.slice(-1800)}`)));
  });
}
function safeHttpsUrl(value) {
  const u=new URL(value);
  if(u.protocol!=="https:") throw new Error("Only HTTPS clip URLs are accepted");
  if(["localhost","127.0.0.1","0.0.0.0","::1"].includes(u.hostname)) throw new Error("Local URLs are not allowed");
  return u;
}
async function download(url,dest,mediaKind="video") {
  safeHttpsUrl(url);
  const response=await fetch(url,{signal:AbortSignal.timeout(120000),redirect:"error"});
  if(!response.ok) throw new Error(`Clip download failed (${response.status})`);
  const type=response.headers.get("content-type")||"";
  if(!(type.startsWith(`${mediaKind}/`) || type.includes("octet-stream"))) throw new Error(`URL did not return a ${mediaKind} file`);
  const declared=Number(response.headers.get("content-length")||0);
  if(declared>MAX_CLIP_BYTES) throw new Error("Clip exceeds configured size limit");
  const data=Buffer.from(await response.arrayBuffer());
  if(data.length>MAX_CLIP_BYTES) throw new Error("Clip exceeds configured size limit");
  await fs.writeFile(dest,data);
}

// Normalizes each clip to common dimensions/fps/codecs before concat, avoiding
// concat-demuxer failures caused by mismatched source codecs, timebases or sizes.
export async function stitchClips({clips, outputName, width=1920, height=1080, fps=30, musicUrl, musicVolume=0.12}) {
  if(!Array.isArray(clips)||clips.length<1||clips.length>MAX_CLIPS) throw new Error(`Provide 1–${MAX_CLIPS} clips`);
  if(![24,25,30,50,60].includes(fps)) throw new Error("Unsupported frame rate");
  if(![1280,1920].includes(width)||![720,1080].includes(height)) throw new Error("Output dimensions must be 1280x720 or 1920x1080");
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),"animagic-render-"));
  try {
    const normalized=[];
    for(let i=0;i<clips.length;i++) {
      const source=path.join(dir,`source-${i}.mp4`), target=path.join(dir,`clip-${i}.mp4`);
      await download(clips[i].url,source);
      await run(["-y","-i",source,"-map","0:v:0","-map","0:a?","-vf",`scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,fps=${fps},format=yuv420p`,"-c:v","libx264","-preset","veryfast","-crf","20","-c:a","aac","-ar","48000","-ac","2","-af","aresample=async=1:first_pts=0","-movflags","+faststart",target]);
      normalized.push(target);
    }
    const list=path.join(dir,"concat.txt");
    await fs.writeFile(list,normalized.map(p=>`file '${p.replaceAll("'","'\\''")}'`).join("\n"));
    const output=path.join(dir,`${crypto.randomUUID()}.mp4`);
    if(musicUrl) {
      const music=path.join(dir,"music.audio"); await download(musicUrl,music,"audio");
      await run(["-y","-f","concat","-safe","0","-i",list,"-stream_loop","-1","-i",music,"-filter_complex",`[1:a]volume=${Math.max(0,Math.min(1,Number(musicVolume)||0.12))}[bg];[0:a]volume=1[orig];[orig][bg]amix=inputs=2:duration=first:dropout_transition=2[a]`,"-map","0:v","-map","[a]","-c:v","copy","-c:a","aac","-shortest","-movflags","+faststart",output]);
    } else {
      await run(["-y","-f","concat","-safe","0","-i",list,"-c","copy","-movflags","+faststart",output]);
    }
    return {path:output, filename:outputName||"animagic-final.mp4", cleanup:()=>fs.rm(dir,{recursive:true,force:true})};
  } catch(e) { await fs.rm(dir,{recursive:true,force:true}); throw e; }
}
