import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  WandSparkles, LayoutDashboard, Users, Mic2, Languages, Captions,
  Film, Settings2, Search, Bell, ChevronDown, Plus, Sparkles, Play,
  Upload, Download, Clock3, CheckCircle2, Circle, MoreHorizontal,
  AudioLines, Volume2, Globe2, Clapperboard, FileVideo2, SlidersHorizontal,
  Menu, X, ArrowUpRight, ShieldCheck, Crown, Zap, FolderOpen, Trash2
} from "lucide-react";
import "./styles.css";

const modules = [
  { id:"overview", label:"Overview", icon:LayoutDashboard, group:"Workspace" },
  { id:"characters", label:"Character memory", icon:Users, group:"Production engines", tint:"violet" },
  { id:"voice", label:"Voice engine", icon:Mic2, group:"Production engines", tint:"blue" },
  { id:"translation", label:"Translation", icon:Languages, group:"Production engines", tint:"pink" },
  { id:"subtitles", label:"Subtitle engine", icon:Captions, group:"Production engines", tint:"green" },
  { id:"renderer", label:"Video renderer", icon:Film, group:"Production engines", tint:"red" },
];

function Pill({children, tone="neutral"}) { return <span className={`pill ${tone}`}>{children}</span>; }
function SectionTitle({eyebrow,title,desc,action}) {
  return <div className="section-title"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{desc}</p></div>{action}</div>;
}
function Stat({label,value,sub,icon:Icon,tone}) {
  return <div className="stat glass"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-sub">{sub}</div></div></div>;
}
function Switch({checked,onChange}) { return <button className={`switch ${checked?"on":""}`} onClick={()=>onChange(!checked)} aria-label="Toggle setting"><span/></button>; }

function App() {
  const [active,setActive] = useState("overview");
  const [mobileNav,setMobileNav] = useState(false);
  const [project,setProject] = useState("The Last Light");
  const [characters,setCharacters] = useState([
    {name:"Maya Chen",role:"Lead survivor",voice:"Warm, restrained · Female",look:"Short dark hair, olive jacket",color:"pink",memory:"Practical, observant, protective. Carries a cracked radio."},
    {name:"Eli Brooks",role:"Reluctant ally",voice:"Low, calm · Male",look:"Curly hair, charcoal hoodie",color:"blue",memory:"Distrustful but loyal. Searching for his younger sister."}
  ]);
  const [newName,setNewName] = useState("");
  const [newRole,setNewRole] = useState("");
  const [voice,setVoice] = useState("Warm natural female");
  const [voiceText,setVoiceText] = useState("We need to leave before it gets dark.");
  const [sourceLang,setSourceLang] = useState("English");
  const [targetLang,setTargetLang] = useState("Hindi");
  const [translationText,setTranslationText] = useState("We need to leave before it gets dark.");
  const [subtitleStyle,setSubtitleStyle] = useState("Clean white");
  const [subtitleLang,setSubtitleLang] = useState("English");
  const [burnIn,setBurnIn] = useState(false);
  const [music,setMusic] = useState(true);
  const [normalize,setNormalize] = useState(true);
  const [renderQuality,setRenderQuality] = useState("1080p");
  const [renderFormat,setRenderFormat] = useState("MP4");
  const [notice,setNotice] = useState("");
  const [apiStatus,setApiStatus] = useState("checking");
  const [scenePrompt,setScenePrompt] = useState("A rain-soaked city at dusk, with a lone survivor walking through the empty street.");
  const [animationStyle,setAnimationStyle] = useState("Anime" );
  const animationStyles = [
    {group:"2D animation",items:["Traditional hand-drawn 2D","Modern 2D TV animation","Anime","Chibi anime","Western cartoon","Limited animation","Cut-out 2D","Paper-cutout animation","Puppet 2D","Rubber-hose cartoon"]},
    {group:"3D animation",items:["Stylized 3D animation","Pixar-like family 3D","Photorealistic 3D CGI","Low-poly 3D","Voxel animation","Claymation 3D","3D anime","Cel-shaded 3D"]},
    {group:"Stop motion & practical",items:["Stop-motion puppets","Claymation","Lego / brick-film style","Paper stop-motion","Pixilation","Miniature-set stop motion"]},
    {group:"Illustrative & experimental",items:["Watercolor animation","Gouache storybook","Oil-painting animation","Ink-and-wash animation","Comic-book motion","Graphic-novel animation","Silhouette animation","Sand animation","Pencil-sketch animation"]},
    {group:"Digital & stylized",items:["Pixel-art animation","Motion graphics","Kinetic typography","Vector animation","Neon cyberpunk animation","Retro  VHS animation","Isometric animation","Rotoscope animation","Mixed-media animation"]}
  ];
  const [renderJob,setRenderJob] = useState(null);
  useEffect(() => {
    fetch("/api/health").then(r => r.ok ? r.json() : Promise.reject()).then(data => setApiStatus(data.videoProviderConfigured ? "online" : "no-key")).catch(() => setApiStatus("offline"));
  }, []);
  const startRenderJob = async () => {
    if (!scenePrompt.trim() || scenePrompt.trim().length < 5) return toast("Enter a scene description of at least 5 characters.");
    try {
      const response = await fetch("/api/video-jobs", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ projectId: project.toLowerCase().replace(/[^a-z0-9]+/g,"-"), style:animationStyle, scenes:[{prompt:scenePrompt.trim(),durationSeconds:5,aspectRatio:"1280:720"}] }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
      setRenderJob(data);
      toast(`Render job ${data.id} queued. Check its status below.`);
    } catch (error) {
      toast(error.message === "Failed to fetch" ? "API is offline. Start the server and add your provider key." : error.message);
    }
  };
  const [jobs,setJobs] = useState([
    {name:"The Last Light",kind:"Zombie survival · 15 min",status:"Story ready",tone:"green",progress:32},
    {name:"Cloud Kingdom",kind:"Fantasy · 8 min",status:"Character design",tone:"blue",progress:12}
  ]);
  const activeModule = modules.find(m=>m.id===active);

  const toast = (msg) => { setNotice(msg); window.clearTimeout(toast.timer); toast.timer=window.setTimeout(()=>setNotice(""),3200); };
  const addCharacter = () => {
    if(!newName.trim()) return toast("Add a character name first.");
    setCharacters([...characters,{name:newName,role:newRole||"Supporting character",voice:"Unassigned",look:"Add visual description",color:"green",memory:"No story memories added yet."}]);
    setNewName(""); setNewRole(""); toast("Character profile added to this prototype.");
  };

  const header = (
    <header className="topbar">
      <button className="mobile-menu icon-btn" onClick={()=>setMobileNav(!mobileNav)}>{mobileNav?<X/>:<Menu/>}</button>
      <div className="crumb"><span>Studio</span><b>/</b><strong>{activeModule?.label || "Overview"}</strong></div>
      <div className="top-actions">
        <div className="project-select"><Clapperboard size={15}/><span>{project}</span><ChevronDown size={14}/></div>
        <button className="icon-btn" aria-label="Search"><Search size={18}/></button>
        <button className="icon-btn notification" aria-label="Notifications"><Bell size={18}/><i/></button>
        <div className="avatar">P</div>
      </div>
    </header>
  );

  const sidebar = (
    <aside className={`sidebar ${mobileNav?"show":""}`}>
      <div className="brand">
        <div className="brand-mark"><WandSparkles size={21}/></div>
        <div><b>ANIMAGIC</b><span>AI CREATIVE STUDIO</span></div>
        <button className="close-nav icon-btn" onClick={()=>setMobileNav(false)}><X size={18}/></button>
      </div>
      <button className="new-project" onClick={()=>toast("New project flow will connect to the Story Engine.")}><Plus size={17}/> New project</button>
      {["Workspace","Production engines"].map(group=><div className="nav-group" key={group}>
        <div className="nav-caption">{group}</div>
        {modules.filter(m=>m.group===group).map(m=><button key={m.id} className={`nav-item ${active===m.id?"active":""}`} onClick={()=>{setActive(m.id);setMobileNav(false);}}>
          <m.icon size={17}/><span>{m.label}</span>{m.id==="renderer"&&<span className="nav-dot"/>}
        </button>)}
      </div>)}
      <div className="sidebar-bottom">
        <div className="plan-card glass">
          <div className="plan-head"><Crown size={16}/><b>Creator plan</b><Pill tone="pink">Free</Pill></div>
          <p>Upgrade for longer renders and premium voices.</p>
          <div className="usage"><span/><i/></div>
          <div className="usage-label"><span>Monthly render minutes</span><b>12 / 30</b></div>
          <button onClick={()=>toast("Plans and billing will be connected in a later release.")}>Explore plans <ArrowUpRight size={14}/></button>
        </div>
        <button className="nav-item settings" onClick={()=>toast("Settings module is planned.")}><Settings2 size={17}/> Settings</button>
        <div className="user-row"><div className="avatar">P</div><div><b>Padumi</b><span>Free workspace</span></div><MoreHorizontal size={18}/></div>
      </div>
    </aside>
  );

  const overview = <div className="page">
    <SectionTitle eyebrow="YOUR CREATIVE WORKSPACE" title="Good morning, Padumi" desc="Your animation pipeline, all in one place." action={<button className="btn primary" onClick={()=>setActive("characters")}><Plus size={16}/> Start creating</button>}/>
    <div className="stats-grid">
      <Stat label="Active projects" value="02" sub="Across your workspace" icon={Clapperboard} tone="red"/>
      <Stat label="Characters saved" value={String(characters.length).padStart(2,"0")} sub="Memory profiles" icon={Users} tone="violet"/>
      <Stat label="Render minutes" value="12 / 30" sub="Free plan usage" icon={Clock3} tone="blue"/>
      <Stat label="Engines ready" value="05" sub="UI modules configured" icon={Zap} tone="green"/>
    </div>
    <div className="content-grid">
      <section className="panel glass">
        <div className="panel-head"><div><h2>Production pipeline</h2><p>Move from story idea to final cut.</p></div><Pill tone="green">5 modules</Pill></div>
        <div className="pipeline">
          {modules.filter(m=>m.id!=="overview").map((m,i)=><button className="pipeline-item" key={m.id} onClick={()=>setActive(m.id)}>
            <div className={`pipeline-icon ${m.tint}`}><m.icon size={18}/></div><div className="pipeline-copy"><b>{m.label}</b><span>{["Store consistent character details","Create dialogue and character voices","Localize scripts for new audiences","Time captions to dialogue and audio","Assemble scenes into a finished video"][i]}</span></div><ArrowUpRight size={16}/>
          </button>)}
        </div>
      </section>
      <section className="panel glass recent">
        <div className="panel-head"><div><h2>Recent projects</h2><p>Pick up where you left off.</p></div><button className="text-btn" onClick={()=>toast("Project library will be connected to cloud storage.")}>View all</button></div>
        {jobs.map((j,i)=><div className="job" key={j.name}><div className={`job-thumb thumb-${i}`}><Film size={22}/></div><div className="job-info"><b>{j.name}</b><span>{j.kind}</span><div className="progress"><i style={{width:j.progress+"%"}}/></div></div><Pill tone={j.tone}>{j.status}</Pill></div>)}
      </section>
    </div>
    <div className="banner"><div className="banner-icon"><Sparkles size={22}/></div><div><b>Your creative toolkit is taking shape.</b><span>Character memory, voice, translation, subtitles and rendering now share one workflow.</span></div><button className="btn light" onClick={()=>setActive("renderer")}>Open renderer <ArrowUpRight size={15}/></button></div>
  </div>;

  const charactersPage = <div className="page">
    <SectionTitle eyebrow="ENGINE 01 · CONTINUITY" title="Character memory" desc="Build reusable character profiles so every scene remembers who they are." action={<button className="btn primary" onClick={()=>document.getElementById("add-character")?.scrollIntoView({behavior:"smooth"})}><Plus size={16}/> Add character</button>}/>
    <div className="stats-grid compact">
      <Stat label="Character profiles" value={String(characters.length).padStart(2,"0")} sub="In this project" icon={Users} tone="violet"/>
      <Stat label="Continuity memory" value="On" sub="Profile-level notes" icon={ShieldCheck} tone="green"/>
      <Stat label="Voice assignments" value={characters.filter(c=>c.voice!=="Unassigned").length.toString()} sub="Assigned identities" icon={AudioLines} tone="blue"/>
    </div>
    <div className="character-grid">{characters.map((c,i)=><div className="character-card glass" key={c.name}>
      <div className={`character-art ${c.color}`}><div className="character-orb">{c.name.split(" ").map(n=>n[0]).join("").slice(0,2)}</div><Pill tone="white">Character {String(i+1).padStart(2,"0")}</Pill><button className="more-float" onClick={()=>toast("Character editing will be expanded in the next build.")}><MoreHorizontal/></button></div>
      <div className="character-body"><div className="character-title"><div><h3>{c.name}</h3><span>{c.role}</span></div><Pill tone={c.voice==="Unassigned"?"pink":"green"}>{c.voice==="Unassigned"?"Needs voice":"Voice linked"}</Pill></div>
      <div className="detail-line"><Users size={14}/><span>{c.look}</span></div><div className="detail-line"><Mic2 size={14}/><span>{c.voice}</span></div>
      <div className="memory-note"><b>Story memory</b><p>{c.memory}</p></div><button className="outline-btn" onClick={()=>toast(`Memory profile for ${c.name} selected.`)}>Open memory profile <ArrowUpRight size={14}/></button></div>
    </div>)}</div>
    <section className="panel glass add-panel" id="add-character"><div className="panel-head"><div><h2>Add a character profile</h2><p>Start a persistent identity record for your story.</p></div><Pill tone="violet">Memory vault</Pill></div>
      <div className="form-grid"><label>Character name<input value={newName} onChange={e=>setNewName(e.target.value)} placeholder="e.g. Aria Stone"/></label><label>Role in story<input value={newRole} onChange={e=>setNewRole(e.target.value)} placeholder="e.g. Lead detective"/></label></div><button className="btn primary" onClick={addCharacter}><Plus size={16}/> Save character</button>
    </section>
    <div className="info-note"><ShieldCheck size={17}/><span><b>Continuity rule:</b> production workers should inject the approved character description and reference assets into every relevant scene prompt. This UI prototype stores profile data only in browser state.</span></div>
  </div>;

  const voicePage = <div className="page">
    <SectionTitle eyebrow="ENGINE 02 · AUDIO IDENTITY" title="AI voice engine" desc="Assign a voice to every character and prepare narration for dubbing." action={<Pill tone="blue">Voice workspace</Pill>}/>
    <div className="content-grid">
      <section className="panel glass"><div className="panel-head"><div><h2>Voice studio</h2><p>Configure a voice and preview the script.</p></div><div className="round-icon blue"><AudioLines/></div></div>
        <label>Voice preset<select value={voice} onChange={e=>setVoice(e.target.value)}><option>Warm natural female</option><option>Calm documentary male</option><option>Youthful expressive</option><option>Deep cinematic narrator</option><option>Bright animated character</option></select></label>
        <label>Text to speak<textarea rows="5" value={voiceText} onChange={e=>setVoiceText(e.target.value)}/></label>
        <div className="voice-meta"><span><Volume2 size={15}/> Natural expression</span><span><Clock3 size={15}/> Approx. {Math.max(1,Math.ceil(voiceText.length/14))} sec</span></div>
        <button className="btn primary" onClick={()=>toast("Voice preview requires a connected TTS provider and server API key.")}><Play size={16}/> Generate voice preview</button>
      </section>
      <section className="panel glass"><div className="panel-head"><div><h2>Character voice casting</h2><p>Voice identity assignments.</p></div></div>
        {characters.map(c=><div className="cast-row" key={c.name}><div className="avatar soft">{c.name.split(" ").map(n=>n[0]).join("")}</div><div className="cast-info"><b>{c.name}</b><span>{c.role}</span></div><select aria-label={`Voice for ${c.name}`} defaultValue="Auto match"><option>Auto match</option><option>Warm natural female</option><option>Calm documentary male</option><option>Deep cinematic narrator</option></select></div>)}
        <div className="info-note"><Mic2 size={16}/><span>Use only voices you have rights and consent to use. Voice cloning requires explicit permission from the speaker.</span></div>
      </section>
    </div>
    <section className="panel glass"><div className="panel-head"><div><h2>Audio controls</h2><p>Defaults for dialogue and narration generation.</p></div></div><div className="settings-list">
      <div><div><b>Emotion-aware delivery</b><span>Use scene mood and dialogue context.</span></div><Switch checked={true} onChange={()=>toast("Setting saved in prototype only.")}/></div>
      <div><div><b>Separate character audio tracks</b><span>Keep each speaker on an editable track.</span></div><Switch checked={true} onChange={()=>toast("Setting saved in prototype only.")}/></div>
      <div><div><b>Noise cleanup and leveling</b><span>Normalize dialogue before final mix.</span></div><Switch checked={normalize} onChange={setNormalize}/></div>
    </div></section>
  </div>;

  const translationPage = <div className="page">
    <SectionTitle eyebrow="ENGINE 03 · LOCALIZATION" title="Translation engine" desc="Translate dialogue while preserving meaning, tone and character voice." action={<Pill tone="pink">Multilingual studio</Pill>}/>
    <section className="panel glass translate-panel"><div className="language-pair"><label>Source language<select value={sourceLang} onChange={e=>setSourceLang(e.target.value)}>{["English","Hindi","Assamese","Bengali","Spanish","French","Japanese","Arabic"].map(x=><option>{x}</option>)}</select></label><button className="swap" onClick={()=>{setSourceLang(targetLang);setTargetLang(sourceLang)}}><Languages size={17}/></button><label>Target language<select value={targetLang} onChange={e=>setTargetLang(e.target.value)}>{["Hindi","English","Assamese","Bengali","Spanish","French","Japanese","Arabic"].map(x=><option>{x}</option>)}</select></label></div>
      <div className="translation-columns"><label>Original script<textarea rows="8" value={translationText} onChange={e=>setTranslationText(e.target.value)}/><small>{sourceLang} · Source text</small></label><div className="translated-output"><div className="output-label"><span>Translated script</span><Pill tone="pink">{targetLang}</Pill></div><div className="empty-translation">Your translated dialogue will appear here after connecting a translation provider.</div><small>Character tone and glossary will be preserved when configured.</small></div></div>
      <div className="translation-options"><label className="check-label"><input type="checkbox" defaultChecked/> Preserve character names</label><label className="check-label"><input type="checkbox" defaultChecked/> Adapt idioms naturally</label><label className="check-label"><input type="checkbox"/> Show side-by-side review</label></div>
      <button className="btn primary" onClick={()=>toast("Translation provider is not connected. Add server-side credentials to enable translation.")}><Languages size={16}/> Translate script</button>
    </section>
    <div className="info-note"><Globe2 size={17}/><span>Translation output should be reviewed for meaning, cultural context and timing before voice generation.</span></div>
  </div>;

  const subtitlesPage = <div className="page">
    <SectionTitle eyebrow="ENGINE 04 · CAPTIONS" title="Subtitle engine" desc="Create synchronized subtitles and export captions for every language." action={<Pill tone="green">Caption workspace</Pill>}/>
    <div className="content-grid">
      <section className="panel glass"><div className="panel-head"><div><h2>Subtitle settings</h2><p>Choose language and visual treatment.</p></div><div className="round-icon green"><Captions/></div></div>
        <label>Subtitle language<select value={subtitleLang} onChange={e=>setSubtitleLang(e.target.value)}>{["English","Hindi","Assamese","Bengali","Spanish","French","Japanese","Arabic"].map(x=><option>{x}</option>)}</select></label>
        <label>Subtitle style<select value={subtitleStyle} onChange={e=>setSubtitleStyle(e.target.value)}>{["Clean white","Cinematic lower third","Bold karaoke","Minimal outline"].map(x=><option>{x}</option>)}</select></label>
        <div className="settings-list"><div><div><b>Burn subtitles into video</b><span>Permanent captions in the rendered image.</span></div><Switch checked={burnIn} onChange={setBurnIn}/></div><div><div><b>Speaker labels</b><span>Identify who is speaking.</span></div><Switch checked={true} onChange={()=>toast("Speaker labels setting updated in prototype.")}/></div><div><div><b>Auto line breaks</b><span>Keep captions readable on mobile.</span></div><Switch checked={true} onChange={()=>toast("Line break setting updated in prototype.")}/></div></div>
      </section>
      <section className="panel glass preview-panel"><div className="panel-head"><div><h2>Live style preview</h2><p>Illustrative preview, not generated footage.</p></div><Pill tone="green">Preview</Pill></div>
        <div className="video-preview"><div className="preview-scene"><div className="moon"/><div className="horizon"/></div><div className={`subtitle-sample ${subtitleStyle==="Bold karaoke"?"karaoke":subtitleStyle==="Cinematic lower third"?"lower":""}`}>We need to leave before it gets dark.</div><div className="preview-controls"><Play size={15}/><span>00:04</span><div className="mini-track"><i/></div><span>00:12</span></div></div>
        <div className="export-row"><button className="outline-btn" onClick={()=>toast("SRT export will be available when captions are generated.")}><Download size={15}/> Export SRT</button><button className="outline-btn" onClick={()=>toast("VTT export will be available when captions are generated.")}><Download size={15}/> Export VTT</button></div>
      </section>
    </div>
    <section className="panel glass"><div className="panel-head"><div><h2>Caption workflow</h2><p>From audio to timed subtitle files.</p></div></div><div className="steps"><div><span>01</span><b>Transcribe dialogue</b><small>Speech recognition with timestamps</small></div><div><span>02</span><b>Translate captions</b><small>Optional multilingual output</small></div><div><span>03</span><b>Review timing</b><small>Adjust line length and speaker labels</small></div><div><span>04</span><b>Export captions</b><small>SRT, VTT or burned-in video</small></div></div></section>
  </div>;

  const rendererPage = <div className="page">
    <SectionTitle eyebrow="ENGINE 05 · FINAL ASSEMBLY" title="Video renderer" desc="Assemble generated scenes, dialogue, music and subtitles into one finished film." action={<Pill tone="red">Render queue</Pill>}/>
    <div className="render-layout">
      <section className="panel glass render-main"><div className="panel-head"><div><h2>Timeline assembly</h2><p>{project} · Scene-based composition</p></div><Pill tone={apiStatus === "online" ? "green" : "neutral"}>{apiStatus === "no-key" ? "API online · key missing" : `API ${apiStatus}`}</Pill></div>
        <div className="timeline-head"><span>00:00</span><span>03:00</span><span>06:00</span><span>09:00</span><span>12:00</span><span>15:00</span></div>
        <div className="timeline"><div className="track-label">VIDEO</div><div className="track"><i className="clip c1">Scene 01</i><i className="clip c2">Scene 02</i><i className="clip c3">Scene 03</i><i className="clip c4">Scene 04</i></div><div className="track-label">VOICE</div><div className="track voice-track"><i/><i/><i/></div><div className="track-label">MUSIC</div><div className="track music-track"><i/></div><div className="track-label">SUBS</div><div className="track sub-track"><i/><i/><i/><i/></div></div>
        <div className="timeline-legend"><span><i className="dot red"/> Video scenes</span><span><i className="dot blue"/> Voice tracks</span><span><i className="dot pink"/> Music</span><span><i className="dot green"/> Subtitles</span></div>
      </section>
      <section className="panel glass render-settings"><div className="panel-head"><div><h2>Export settings</h2><p>Final output configuration.</p></div><div className="round-icon red"><FileVideo2/></div></div>
        <label>Resolution<select value={renderQuality} onChange={e=>setRenderQuality(e.target.value)}><option>720p</option><option>1080p</option><option>4K</option></select></label>
        <label>File format<select value={renderFormat} onChange={e=>setRenderFormat(e.target.value)}><option>MP4</option><option>MOV</option><option>WebM</option></select></label>
        <div className="settings-list"><div><div><b>Background music mix</b><span>Include soundtrack.</span></div><Switch checked={music} onChange={setMusic}/></div><div><div><b>Audio normalization</b><span>Balance dialogue and music.</span></div><Switch checked={normalize} onChange={setNormalize}/></div><div><div><b>Burn in subtitles</b><span>{burnIn?"Enabled":"Optional captions track"}</span></div><Switch checked={burnIn} onChange={setBurnIn}/></div></div>
        <div className="render-summary"><div><span>Estimated film length</span><b>15:00</b></div><div><span>Output</span><b>{renderQuality} · {renderFormat}</b></div></div>
        <label>Animation style<select value={animationStyle} onChange={e=>setAnimationStyle(e.target.value)}>{animationStyles.map(group=><optgroup key={group.group} label={group.group}>{group.items.map(item=><option key={item}>{item}</option>)}</optgroup>)}</select></label>
        <div className="animation-style-note"><Sparkles size={15}/><span>Selected look: <b>{animationStyle}</b>. This style is included in the generation prompt for every scene.</span></div>
        <label className="scene-prompt-label">Scene prompt<textarea rows="4" value={scenePrompt} onChange={e=>setScenePrompt(e.target.value)} placeholder="Describe the scene to generate…" /></label>
        <button className="btn primary full" onClick={startRenderJob} disabled={apiStatus !== "online"}><Film size={16}/> {apiStatus === "online" ? `Generate ${animationStyle} scene with Runway` : apiStatus === "no-key" ? "Add Runway key to enable generation" : "Start API to enable generation"}</button>
        {renderJob && <div className="info-note"><CheckCircle2 size={17}/><span>Job queued: {renderJob.id} · {renderJob.sceneCount} scene. Poll <code>{renderJob.statusUrl}</code> on the API for status.</span></div>}
      </section>
    </div>
    <div className="info-note"><ShieldCheck size={17}/><span>Real rendering requires generated scene files, audio assets and subtitle files. The current timeline is a UI preview; it does not create an MP4 yet.</span></div>
  </div>;

  const pages = {overview,characters:charactersPage,voice:voicePage,translation:translationPage,subtitles:subtitlesPage,renderer:rendererPage};

  return <div className="app-shell">
    {sidebar}
    <main className="main-area">{header}{pages[active]}<footer>© 2026 ANIMAGIC AI <span>•</span> Create stories without limits.</footer></main>
    {notice&&<div className="toast"><CheckCircle2 size={17}/>{notice}</div>}
    {mobileNav&&<div className="scrim" onClick={()=>setMobileNav(false)}/>}
  </div>;
}

createRoot(document.getElementById("root")).render(<App/>);
