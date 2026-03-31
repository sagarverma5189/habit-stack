import { useState, useEffect, useRef, useCallback } from "react";

// ─── Constants ───────────────────────────────────────────────────────────────
const DEFAULT_HABITS = [
  { id: 1, name: "Morning workout",        emoji: "🏋️", color: "#FF6B35", reminder: "07:00" },
  { id: 2, name: "Drink 8 glasses of water",emoji: "💧", color: "#4ECDC4", reminder: "09:00" },
  { id: 3, name: "Read for 20 minutes",    emoji: "📚", color: "#45B7D1", reminder: "21:00" },
  { id: 4, name: "Meditate",               emoji: "🧘", color: "#96CEB4", reminder: "08:00" },
  { id: 5, name: "Sleep by 11pm",          emoji: "😴", color: "#DDA0DD", reminder: "22:30" },
];
const EMOJIS  = ["🏋️","💧","📚","🧘","😴","🥗","🚶","✍️","🎯","🧠","💊","🌿","🎸","🍎","☀️","🧹","💻","🎨","🏃","🛁"];
const COLORS  = ["#FF6B35","#4ECDC4","#45B7D1","#96CEB4","#DDA0DD","#F7DC6F","#82E0AA","#F1948A","#85C1E9","#D2B4DE"];
const STREAK_MILESTONES = [3,7,14,21,30,60,100];

// ─── Helpers ─────────────────────────────────────────────────────────────────
const getTodayKey  = () => new Date().toISOString().split("T")[0];
const dateKey      = (d) => d.toISOString().split("T")[0];

function getMonthDates(year, month) {
  const days = [];
  const d = new Date(year, month, 1);
  while (d.getMonth() === month) { days.push(dateKey(new Date(d))); d.setDate(d.getDate()+1); }
  return days;
}
function getWeekDates() {
  const today = new Date();
  return Array.from({length:7},(_,i)=>{ const d=new Date(today); d.setDate(today.getDate()-(6-i)); return dateKey(d); });
}
function fmt12(t) {
  if(!t) return "No reminder";
  const [h,m]=t.split(":").map(Number);
  return `${h%12||12}:${String(m).padStart(2,"0")} ${h>=12?"PM":"AM"}`;
}
function getRating(pct) {
  if(pct>=90) return {label:"Excellent",  color:"#4ECDC4"};
  if(pct>=70) return {label:"Good",        color:"#82E0AA"};
  if(pct>=50) return {label:"Fair",        color:"#F7DC6F"};
  if(pct>=25) return {label:"Needs work",  color:"#F1948A"};
  return              {label:"Just starting",color:"#666"};
}
function formatDateLabel(dateStr) {
  return new Date(dateStr+"T00:00:00").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"});
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function ReminderRow({ habit, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(habit.reminder||"");
  return (
    <div style={{background:"#111",border:"1px solid #1E1E1E",borderLeft:`3px solid ${habit.color}`,borderRadius:"6px",padding:"14px 16px"}}>
      <div style={{display:"flex",alignItems:"center",gap:"12px"}}>
        <span style={{fontSize:"20px"}}>{habit.emoji}</span>
        <div style={{flex:1}}>
          <div style={{fontSize:"13px",color:"#ccc",marginBottom:"2px"}}>{habit.name}</div>
          {!editing && <div style={{fontSize:"11px",color:habit.reminder?habit.color:"#444"}}>{habit.reminder?`🔔 ${fmt12(habit.reminder)} daily`:"No reminder set"}</div>}
        </div>
        {!editing
          ? <button onClick={()=>{setVal(habit.reminder||"");setEditing(true);}} style={btnSm}>EDIT</button>
          : <button onClick={()=>{onUpdate(habit.id,"");setEditing(false);}} style={{...btnSm,color:"#F1948A",borderColor:"#F1948A33"}}>CLEAR</button>}
      </div>
      {editing && (
        <div style={{marginTop:"12px",display:"flex",gap:"8px",alignItems:"center"}}>
          <input type="time" value={val} onChange={e=>setVal(e.target.value)} style={{flex:1,...timeInputStyle}}/>
          <button onClick={()=>{onUpdate(habit.id,val);setEditing(false);}} style={{background:habit.color,border:"none",borderRadius:"6px",color:"#0D0D0D",fontFamily:"inherit",fontSize:"11px",fontWeight:"bold",letterSpacing:"1px",padding:"9px 14px",cursor:"pointer"}}>SAVE</button>
          <button onClick={()=>setEditing(false)} style={{background:"#1A1A1A",border:"1px solid #2A2A2A",borderRadius:"6px",color:"#666",fontFamily:"inherit",fontSize:"11px",padding:"9px 10px",cursor:"pointer"}}>✕</button>
        </div>
      )}
    </div>
  );
}

// ─── Shared styles ────────────────────────────────────────────────────────────
const btnSm = {background:"#1E1E1E",border:"1px solid #2A2A2A",borderRadius:"4px",color:"#888",fontFamily:"inherit",fontSize:"10px",letterSpacing:"1px",padding:"5px 10px",cursor:"pointer"};
const inputBase = {width:"100%",background:"#0D0D0D",border:"1px solid #2A2A2A",borderRadius:"6px",color:"#F5F0E8",fontFamily:"inherit",fontSize:"14px",padding:"11px 14px",outline:"none",boxSizing:"border-box"};
const timeInputStyle = {background:"#0D0D0D",border:"1px solid #2A2A2A",borderRadius:"6px",color:"#F5F0E8",fontFamily:"inherit",fontSize:"14px",padding:"9px 12px",outline:"none",colorScheme:"dark"};

// ─── Main Component ───────────────────────────────────────────────────────────
export default function HabitTracker() {
  const [habits,     setHabits]     = useState(()=>{ try{return JSON.parse(localStorage.getItem("ht_habits"))||DEFAULT_HABITS;}catch{return DEFAULT_HABITS;}});
  const [completions,setCompletions]= useState(()=>{ try{return JSON.parse(localStorage.getItem("ht_completions"))||{};}catch{return {};}});
  const [showAdd,    setShowAdd]    = useState(false);
  const [newName,    setNewName]    = useState("");
  const [newEmoji,   setNewEmoji]   = useState("🎯");
  const [newColor,   setNewColor]   = useState("#FF6B35");
  const [newReminder,setNewReminder]= useState("");
  const [activeTab,  setActiveTab]  = useState("today");
  const [deleteMode, setDeleteMode] = useState(false);
  const [celebrateId,setCelebrateId]= useState(null);
  const [milestoneId,setMilestoneId]= useState(null);
  const [notifStatus,setNotifStatus]= useState("default");
  const [toast,      setToast]      = useState(null);
  const [undoStack,  setUndoStack]  = useState([]); // [{habits, completions, label}]
  // month heatmap
  const now = new Date();
  const [heatMonth,  setHeatMonth]  = useState(now.getMonth());
  const [heatYear,   setHeatYear]   = useState(now.getFullYear());
  const [heatHabit,  setHeatHabit]  = useState(null); // null = overall
  // drag state
  const dragIdx  = useRef(null);
  const dragOver = useRef(null);
  const timerRefs= useRef([]);

  const today    = getTodayKey();
  const weekDates= getWeekDates();

  // persistence
  useEffect(()=>{ localStorage.setItem("ht_habits",     JSON.stringify(habits));      },[habits]);
  useEffect(()=>{ localStorage.setItem("ht_completions",JSON.stringify(completions)); },[completions]);

  // notification permission
  useEffect(()=>{ if("Notification" in window) setNotifStatus(Notification.permission); },[]);

  // schedule notifications
  useEffect(()=>{
    timerRefs.current.forEach(t=>clearTimeout(t)); timerRefs.current=[];
    if(notifStatus!=="granted") return;
    const now2=new Date();
    habits.forEach(h=>{
      if(!h.reminder) return;
      const [hr,mn]=h.reminder.split(":").map(Number);
      const rt=new Date(); rt.setHours(hr,mn,0,0);
      if(rt<=now2) return;
      const t=setTimeout(()=>{ if(!isCompleted(h.id)) new Notification(`${h.emoji} Time for: ${h.name}`,{body:"Open Habit Stack to check in!"}); },rt-now2);
      timerRefs.current.push(t);
    });
  },[habits,notifStatus]);

  // set heatmap default habit to first habit
  useEffect(()=>{ if(heatHabit===null && habits.length) setHeatHabit(habits[0].id); },[habits]);

  // helpers
  const showToast = (msg,dur=3000)=>{ setToast(msg); setTimeout(()=>setToast(null),dur); };

  const pushUndo = (label)=>{
    setUndoStack(s=>[...s.slice(-19),{habits:[...habits],completions:{...completions},label}]);
  };

  const undo = ()=>{
    if(!undoStack.length) return;
    const last=undoStack[undoStack.length-1];
    setHabits(last.habits); setCompletions(last.completions);
    setUndoStack(s=>s.slice(0,-1));
    showToast(`↩ Undid: ${last.label}`);
  };

  const isCompleted = (habitId, date=today)=> completions[date]?.includes(habitId)||false;

  // Streak with 1-day grace period
  const getStreak = (habitId)=>{
    let streak=0, grace=false;
    for(let i=0;i<365;i++){
      const d=new Date(); d.setDate(d.getDate()-i);
      const k=dateKey(d);
      if(isCompleted(habitId,k)){
        streak++;
      } else if(!grace && i>0){
        grace=true; // skip one missed day
      } else {
        break;
      }
    }
    return streak;
  };

  const getWeekRate = (habitId)=> Math.round((weekDates.filter(d=>isCompleted(habitId,d)).length/7)*100);

  const toggleHabit = (habitId, date=today)=>{
    pushUndo(`toggle "${habits.find(h=>h.id===habitId)?.name}" on ${date}`);
    setCompletions(prev=>{
      const dayList=prev[date]||[];
      const already=dayList.includes(habitId);
      if(!already){
        setCelebrateId(habitId); setTimeout(()=>setCelebrateId(null),800);
        // Check milestone
        const newStreak=getStreak(habitId)+1;
        if(STREAK_MILESTONES.includes(newStreak)){
          setTimeout(()=>{ setMilestoneId({id:habitId,streak:newStreak}); setTimeout(()=>setMilestoneId(null),3500); },200);
        }
      }
      return {...prev,[date]:already?dayList.filter(id=>id!==habitId):[...dayList,habitId]};
    });
  };

  const addHabit = ()=>{
    if(!newName.trim()) return;
    pushUndo("add habit");
    const h={id:Date.now(),name:newName.trim(),emoji:newEmoji,color:newColor,reminder:newReminder||""};
    setHabits(prev=>[...prev,h]);
    setNewName(""); setNewEmoji("🎯"); setNewColor("#FF6B35"); setNewReminder(""); setShowAdd(false);
    if(newReminder&&notifStatus==="granted") showToast(`🔔 Reminder set for ${fmt12(newReminder)}`);
  };

  const deleteHabit = (id)=>{
    pushUndo(`delete "${habits.find(h=>h.id===id)?.name}"`);
    setHabits(prev=>prev.filter(h=>h.id!==id));
  };

  const requestNotifications = async()=>{
    if(!("Notification" in window)){showToast("Not supported.");return;}
    const r=await Notification.requestPermission();
    setNotifStatus(r);
    showToast(r==="granted"?"🔔 Reminders enabled!":"Notifications blocked — check browser settings.");
  };

  // ── Export CSV ────────────────────────────────────────────────────────────
  const exportCSV = ()=>{
    const allDates=[...new Set(Object.keys(completions))].sort();
    const header=["Date",...habits.map(h=>`"${h.name}"`)].join(",");
    const rows=allDates.map(d=>{
      const cols=habits.map(h=>isCompleted(h.id,d)?"1":"0");
      return [d,...cols].join(",");
    });
    const csv=[header,...rows].join("\n");
    const blob=new Blob([csv],{type:"text/csv"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a"); a.href=url; a.download="habit-stack-export.csv"; a.click();
    URL.revokeObjectURL(url);
    showToast("📥 CSV exported!");
  };

  // ── Drag-and-drop ─────────────────────────────────────────────────────────
  const onDragStart = (e, idx)=>{ dragIdx.current=idx; e.dataTransfer.effectAllowed="move"; };
  const onDragEnter = (e, idx)=>{ dragOver.current=idx; };
  const onDragEnd   = ()=>{
    if(dragIdx.current===null||dragOver.current===null||dragIdx.current===dragOver.current){ dragIdx.current=null; dragOver.current=null; return; }
    pushUndo("reorder habits");
    const reordered=[...habits];
    const [moved]=reordered.splice(dragIdx.current,1);
    reordered.splice(dragOver.current,0,moved);
    setHabits(reordered);
    dragIdx.current=null; dragOver.current=null;
  };

  // ── Monthly heatmap data ──────────────────────────────────────────────────
  const monthDates = getMonthDates(heatYear, heatMonth);
  const firstDow   = new Date(heatYear, heatMonth, 1).getDay(); // 0=Sun
  const heatCells  = [...Array(firstDow).fill(null), ...monthDates];
  const heatColor  = (dateStr)=>{
    if(!dateStr) return "transparent";
    const habit = habits.find(h=>h.id===heatHabit);
    if(heatHabit && habit){
      return isCompleted(heatHabit, dateStr) ? habit.color : "#1A1A1A";
    }
    // overall
    const done=(completions[dateStr]?.length||0);
    const total=habits.length;
    if(!total) return "#1A1A1A";
    const pct=done/total;
    if(pct===0) return "#1A1A1A";
    if(pct<0.4) return "#2A2020";
    if(pct<0.7) return "#5A3020";
    if(pct<1)   return "#CC6030";
    return "#FF6B35";
  };

  // ── Stats ─────────────────────────────────────────────────────────────────
  const todayCount=(completions[today]||[]).length;
  const todayTotal=habits.length;
  const todayPct=todayTotal?Math.round((todayCount/todayTotal)*100):0;
  const circumference=2*Math.PI*36;
  const dashOffset=circumference-(todayPct/100)*circumference;

  const weeklyStats=(()=>{
    const totalPossible=habits.length*7;
    const totalDone=weekDates.reduce((s,d)=>s+(completions[d]?.length||0),0);
    const overallPct=totalPossible?Math.round((totalDone/totalPossible)*100):0;
    const dayTotals=weekDates.map(d=>({date:d,count:completions[d]?.length||0}));
    const bestHabit=habits.length?habits.reduce((b,h)=>getWeekRate(h.id)>=getWeekRate(b.id)?h:b):null;
    const hardestHabit=habits.length?habits.reduce((w,h)=>getWeekRate(h.id)<=getWeekRate(w.id)?h:w):null;
    return{overallPct,dayTotals,totalDone,totalPossible,bestHabit,hardestHabit};
  })();

  const prevMonth=()=>{ if(heatMonth===0){setHeatMonth(11);setHeatYear(y=>y-1);}else setHeatMonth(m=>m-1); };
  const nextMonth=()=>{ const n=new Date(); if(heatYear>n.getFullYear()||(heatYear===n.getFullYear()&&heatMonth>=n.getMonth())) return; if(heatMonth===11){setHeatMonth(0);setHeatYear(y=>y+1);}else setHeatMonth(m=>m+1); };
  const monthLabel=new Date(heatYear,heatMonth,1).toLocaleDateString("en-US",{month:"long",year:"numeric"});

  const TABS = ["today","week","heatmap","reminders"];

  return (
    <div style={{minHeight:"100vh",background:"#0D0D0D",fontFamily:"'Courier New',Courier,monospace",color:"#F5F0E8"}}>

      {/* ── Toast ── */}
      {toast && (
        <div style={{position:"fixed",top:"16px",left:"50%",transform:"translateX(-50%)",background:"#1E1E1E",border:"1px solid #333",borderRadius:"8px",padding:"10px 18px",fontSize:"12px",color:"#ccc",zIndex:300,whiteSpace:"nowrap",boxShadow:"0 4px 20px #000a",pointerEvents:"none"}}>
          {toast}
        </div>
      )}

      {/* ── Streak Milestone Overlay ── */}
      {milestoneId && (()=>{
        const h=habits.find(x=>x.id===milestoneId.id);
        if(!h) return null;
        return (
          <div style={{position:"fixed",inset:0,display:"flex",alignItems:"center",justifyContent:"center",zIndex:250,pointerEvents:"none"}}>
            <div style={{background:"#141414",border:`2px solid ${h.color}`,borderRadius:"16px",padding:"32px 40px",textAlign:"center",boxShadow:`0 0 60px ${h.color}44`}}>
              <div style={{fontSize:"48px",marginBottom:"8px"}}>🔥</div>
              <div style={{fontSize:"32px",fontWeight:"bold",color:h.color,lineHeight:1}}>{milestoneId.streak}</div>
              <div style={{fontSize:"11px",letterSpacing:"3px",color:"#888",marginTop:"4px"}}>DAY STREAK</div>
              <div style={{fontSize:"13px",color:"#ccc",marginTop:"12px"}}>{h.emoji} {h.name}</div>
              <div style={{fontSize:"11px",color:"#555",marginTop:"6px"}}>Milestone reached! Keep going.</div>
            </div>
          </div>
        );
      })()}

      {/* ── Header ── */}
      <div style={{borderBottom:"1px solid #2A2A2A",padding:"24px 24px 0",background:"#0D0D0D",position:"sticky",top:0,zIndex:10}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:"16px"}}>
          <div>
            <div style={{fontSize:"11px",letterSpacing:"3px",color:"#666",textTransform:"uppercase",marginBottom:"4px"}}>DAILY RITUAL</div>
            <h1 style={{margin:0,fontSize:"26px",fontWeight:"bold",letterSpacing:"-1px",color:"#F5F0E8"}}>Habit Stack</h1>
          </div>
          <div style={{display:"flex",flexDirection:"column",alignItems:"center"}}>
            <svg width="80" height="80" style={{transform:"rotate(-90deg)"}}>
              <circle cx="40" cy="40" r="32" fill="none" stroke="#1E1E1E" strokeWidth="5"/>
              <circle cx="40" cy="40" r="32" fill="none" stroke={todayPct===100?"#4ECDC4":"#FF6B35"} strokeWidth="5" strokeDasharray={2*Math.PI*32} strokeDashoffset={(2*Math.PI*32)-(todayPct/100)*(2*Math.PI*32)} strokeLinecap="round" style={{transition:"stroke-dashoffset 0.6s ease"}}/>
            </svg>
            <div style={{marginTop:"-54px",textAlign:"center",zIndex:1}}>
              <div style={{fontSize:"18px",fontWeight:"bold",color:todayPct===100?"#4ECDC4":"#FF6B35"}}>{todayPct}%</div>
              <div style={{fontSize:"8px",color:"#555",letterSpacing:"1px"}}>DONE</div>
            </div>
            <div style={{height:"16px"}}/>
          </div>
        </div>
        {/* Undo bar */}
        {undoStack.length>0 && (
          <div style={{display:"flex",justifyContent:"flex-end",marginBottom:"8px"}}>
            <button onClick={undo} style={{background:"#1A1A1A",border:"1px solid #333",borderRadius:"5px",color:"#999",fontFamily:"inherit",fontSize:"10px",letterSpacing:"1px",padding:"4px 12px",cursor:"pointer"}}>
              ↩ UNDO
            </button>
          </div>
        )}
        {/* Tabs */}
        <div style={{display:"flex",overflowX:"auto"}}>
          {TABS.map(tab=>(
            <button key={tab} onClick={()=>setActiveTab(tab)} style={{background:"none",border:"none",borderBottom:activeTab===tab?"2px solid #FF6B35":"2px solid transparent",color:activeTab===tab?"#F5F0E8":"#555",fontFamily:"inherit",fontSize:"10px",letterSpacing:"2px",textTransform:"uppercase",padding:"7px 12px 9px",cursor:"pointer",transition:"all 0.2s",whiteSpace:"nowrap"}}>
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div style={{padding:"20px 24px 100px"}}>

        {/* ══════════ TODAY ══════════ */}
        {activeTab==="today" && (
          <>
            <div style={{marginBottom:"8px"}}>
              <span style={{fontSize:"11px",color:"#555",letterSpacing:"2px"}}>{formatDateLabel(today).toUpperCase()} — {todayCount}/{todayTotal} COMPLETE</span>
            </div>
            {habits.length===0 && (
              <div style={{textAlign:"center",padding:"48px 0",color:"#444"}}>
                <div style={{fontSize:"40px",marginBottom:"12px"}}>✦</div>
                <div style={{fontSize:"13px",letterSpacing:"2px"}}>NO HABITS YET</div>
              </div>
            )}
            <div style={{display:"flex",flexDirection:"column",gap:"10px",marginTop:"16px"}}>
              {habits.map((habit,idx)=>{
                const done=isCompleted(habit.id);
                const streak=getStreak(habit.id);
                const celebrating=celebrateId===habit.id;
                return (
                  <div key={habit.id}
                    draggable={deleteMode}
                    onDragStart={e=>onDragStart(e,idx)}
                    onDragEnter={e=>onDragEnter(e,idx)}
                    onDragEnd={onDragEnd}
                    onDragOver={e=>e.preventDefault()}
                    style={{display:"flex",alignItems:"center",background:done?"#141414":"#111",border:`1px solid ${done?habit.color+"55":"#1E1E1E"}`,borderLeft:`3px solid ${done?habit.color:"#2A2A2A"}`,borderRadius:"6px",padding:"12px 14px",cursor:deleteMode?"grab":"pointer",transition:"all 0.25s ease",transform:celebrating?"scale(1.02)":"scale(1)",position:"relative",overflow:"hidden",opacity:dragIdx.current===idx?0.5:1}}
                    onClick={()=>!deleteMode&&toggleHabit(habit.id)}
                  >
                    {done && <div style={{position:"absolute",inset:0,background:`linear-gradient(90deg,${habit.color}08,transparent)`,pointerEvents:"none"}}/>}
                    {deleteMode && <span style={{fontSize:"16px",marginRight:"10px",color:"#444",cursor:"grab"}}>⠿</span>}
                    <div style={{fontSize:"20px",marginRight:"12px",lineHeight:1}}>{habit.emoji}</div>
                    <div style={{flex:1}}>
                      <div style={{fontSize:"13px",fontWeight:done?"normal":"bold",color:done?"#666":"#F5F0E8",textDecoration:done?"line-through":"none"}}>{habit.name}</div>
                      <div style={{display:"flex",gap:"10px",marginTop:"3px",flexWrap:"wrap"}}>
                        {streak>0 && <span style={{fontSize:"10px",color:streak>=7?habit.color:"#666",letterSpacing:"0.5px"}}>🔥 {streak}d streak{STREAK_MILESTONES.includes(streak)?` 🏆`:""}</span>}
                        {habit.reminder && <span style={{fontSize:"10px",color:"#3A3A3A"}}>🔔 {fmt12(habit.reminder)}</span>}
                      </div>
                    </div>
                    {deleteMode
                      ? <button onClick={e=>{e.stopPropagation();deleteHabit(habit.id);}} style={{background:"#FF4444",border:"none",borderRadius:"4px",color:"#fff",fontFamily:"inherit",fontSize:"10px",letterSpacing:"1px",padding:"4px 10px",cursor:"pointer"}}>REMOVE</button>
                      : <div style={{width:"20px",height:"20px",borderRadius:"50%",border:`2px solid ${done?habit.color:"#333"}`,background:done?habit.color:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,transition:"all 0.2s"}}>
                          {done && <span style={{color:"#0D0D0D",fontSize:"11px",fontWeight:"bold"}}>✓</span>}
                        </div>
                    }
                  </div>
                );
              })}
            </div>
            {todayCount===todayTotal&&todayTotal>0 && (
              <div style={{marginTop:"24px",padding:"16px",border:"1px solid #4ECDC455",borderRadius:"6px",background:"#4ECDC410",textAlign:"center"}}>
                <div style={{fontSize:"20px",marginBottom:"4px"}}>✦</div>
                <div style={{fontSize:"12px",letterSpacing:"2px",color:"#4ECDC4"}}>ALL HABITS COMPLETE</div>
                <div style={{fontSize:"11px",color:"#444",marginTop:"4px"}}>You're building something great.</div>
              </div>
            )}
            {deleteMode && (
              <div style={{marginTop:"16px",padding:"10px 14px",background:"#111",border:"1px dashed #2A2A2A",borderRadius:"6px",fontSize:"11px",color:"#555",textAlign:"center",letterSpacing:"1px"}}>
                ⠿ DRAG ROWS TO REORDER • TAP REMOVE TO DELETE
              </div>
            )}
          </>
        )}

        {/* ══════════ WEEK ══════════ */}
        {activeTab==="week" && (
          <>
            {/* Summary */}
            <div style={{background:"#111",border:"1px solid #1E1E1E",borderRadius:"8px",padding:"18px",marginBottom:"24px"}}>
              <div style={{fontSize:"10px",color:"#555",letterSpacing:"2px",marginBottom:"14px"}}>WEEKLY OVERVIEW</div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"16px"}}>
                <div>
                  <div style={{fontSize:"40px",fontWeight:"bold",color:getRating(weeklyStats.overallPct).color,lineHeight:1}}>{weeklyStats.overallPct}%</div>
                  <div style={{fontSize:"11px",color:"#555",marginTop:"4px",letterSpacing:"1px"}}>{getRating(weeklyStats.overallPct).label.toUpperCase()}</div>
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{fontSize:"14px",color:"#888"}}>{weeklyStats.totalDone} / {weeklyStats.totalPossible}</div>
                  <div style={{fontSize:"10px",color:"#444",letterSpacing:"1px",marginTop:"2px"}}>COMPLETIONS</div>
                  <button onClick={exportCSV} style={{marginTop:"8px",background:"#1A1A1A",border:"1px solid #2A2A2A",borderRadius:"5px",color:"#888",fontFamily:"inherit",fontSize:"9px",letterSpacing:"1px",padding:"4px 10px",cursor:"pointer"}}>📥 EXPORT CSV</button>
                </div>
              </div>
              {/* Bar chart */}
              <div style={{display:"flex",gap:"5px",alignItems:"flex-end",height:"52px",marginBottom:"5px"}}>
                {weeklyStats.dayTotals.map(({date,count})=>{
                  const pct=habits.length?count/habits.length:0;
                  const isToday=date===today;
                  return (
                    <div key={date} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",height:"100%",justifyContent:"flex-end"}}>
                      <div style={{width:"100%",borderRadius:"3px 3px 0 0",height:`${Math.max(pct*46,pct>0?4:2)}px`,background:isToday?"#FF6B35":pct===1?"#4ECDC4":pct>0?"#2E2E2E":"#1A1A1A",transition:"height 0.4s ease"}}/>
                    </div>
                  );
                })}
              </div>
              <div style={{display:"flex",gap:"5px"}}>
                {weeklyStats.dayTotals.map(({date})=>(
                  <div key={date} style={{flex:1,textAlign:"center",fontSize:"9px",color:date===today?"#FF6B35":"#444"}}>
                    {new Date(date+"T00:00:00").toLocaleDateString("en-US",{weekday:"short"}).slice(0,1)}
                  </div>
                ))}
              </div>
            </div>

            {/* Insight cards */}
            {habits.length>=2 && (
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"10px",marginBottom:"24px"}}>
                {weeklyStats.bestHabit && (
                  <div style={{background:"#111",border:"1px solid #1E1E1E",borderRadius:"8px",padding:"14px"}}>
                    <div style={{fontSize:"9px",color:"#555",letterSpacing:"2px",marginBottom:"8px"}}>BEST HABIT</div>
                    <div style={{fontSize:"22px",marginBottom:"4px"}}>{weeklyStats.bestHabit.emoji}</div>
                    <div style={{fontSize:"11px",color:"#999",marginBottom:"6px",lineHeight:1.3}}>{weeklyStats.bestHabit.name}</div>
                    <div style={{fontSize:"20px",fontWeight:"bold",color:weeklyStats.bestHabit.color}}>{getWeekRate(weeklyStats.bestHabit.id)}%</div>
                  </div>
                )}
                {weeklyStats.hardestHabit&&weeklyStats.hardestHabit.id!==weeklyStats.bestHabit?.id && (
                  <div style={{background:"#111",border:"1px solid #1E1E1E",borderRadius:"8px",padding:"14px"}}>
                    <div style={{fontSize:"9px",color:"#555",letterSpacing:"2px",marginBottom:"8px"}}>NEEDS FOCUS</div>
                    <div style={{fontSize:"22px",marginBottom:"4px"}}>{weeklyStats.hardestHabit.emoji}</div>
                    <div style={{fontSize:"11px",color:"#999",marginBottom:"6px",lineHeight:1.3}}>{weeklyStats.hardestHabit.name}</div>
                    <div style={{fontSize:"20px",fontWeight:"bold",color:"#F1948A"}}>{getWeekRate(weeklyStats.hardestHabit.id)}%</div>
                  </div>
                )}
              </div>
            )}

            {/* Per habit */}
            <div style={{fontSize:"10px",color:"#555",letterSpacing:"2px",marginBottom:"14px"}}>PER HABIT</div>
            {habits.map(habit=>{
              const rate=getWeekRate(habit.id);
              const streak=getStreak(habit.id);
              return (
                <div key={habit.id} style={{marginBottom:"20px"}}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"7px"}}>
                    <div style={{display:"flex",alignItems:"center"}}>
                      <span style={{fontSize:"15px",marginRight:"8px"}}>{habit.emoji}</span>
                      <span style={{fontSize:"12px",color:"#ccc"}}>{habit.name}</span>
                      {streak>=7 && <span style={{fontSize:"10px",marginLeft:"8px",color:habit.color}}>🔥{streak}d</span>}
                    </div>
                    <span style={{fontSize:"13px",fontWeight:"bold",color:habit.color}}>{rate}%</span>
                  </div>
                  <div style={{background:"#1A1A1A",borderRadius:"3px",height:"4px",overflow:"hidden",marginBottom:"7px"}}>
                    <div style={{width:`${rate}%`,height:"100%",background:habit.color,borderRadius:"3px",transition:"width 0.5s ease"}}/>
                  </div>
                  <div style={{display:"flex",gap:"5px"}}>
                    {weekDates.map(date=>{
                      const done=isCompleted(habit.id,date);
                      const isToday=date===today;
                      return (
                        <div key={date} onClick={()=>toggleHabit(habit.id,date)} title={formatDateLabel(date)}
                          style={{flex:1,aspectRatio:"1",borderRadius:"3px",background:done?habit.color:"#1A1A1A",border:isToday?`1px solid ${habit.color}66`:"1px solid #222",cursor:"pointer",transition:"all 0.2s",display:"flex",alignItems:"center",justifyContent:"center"}}>
                          <span style={{fontSize:"8px",color:done?"#0D0D0D99":"#444"}}>
                            {new Date(date+"T00:00:00").toLocaleDateString("en-US",{weekday:"short"}).slice(0,1)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </>
        )}

        {/* ══════════ HEATMAP ══════════ */}
        {activeTab==="heatmap" && (
          <>
            {/* Habit selector */}
            <div style={{marginBottom:"16px"}}>
              <div style={{fontSize:"10px",color:"#555",letterSpacing:"2px",marginBottom:"8px"}}>VIEW BY HABIT</div>
              <div style={{display:"flex",gap:"6px",flexWrap:"wrap"}}>
                {habits.map(h=>(
                  <button key={h.id} onClick={()=>setHeatHabit(h.id)}
                    style={{background:heatHabit===h.id?h.color:"#1A1A1A",border:`1px solid ${heatHabit===h.id?h.color:"#2A2A2A"}`,borderRadius:"20px",color:heatHabit===h.id?"#0D0D0D":"#888",fontFamily:"inherit",fontSize:"11px",padding:"5px 12px",cursor:"pointer",transition:"all 0.2s"}}>
                    {h.emoji} {h.name.split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* Month nav */}
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"16px"}}>
              <button onClick={prevMonth} style={{background:"none",border:"none",color:"#888",fontSize:"18px",cursor:"pointer",padding:"4px 8px"}}>‹</button>
              <div style={{fontSize:"12px",letterSpacing:"2px",color:"#ccc"}}>{monthLabel.toUpperCase()}</div>
              <button onClick={nextMonth} style={{background:"none",border:"none",color:"#888",fontSize:"18px",cursor:"pointer",padding:"4px 8px"}}>›</button>
            </div>

            {/* Day-of-week labels */}
            <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:"4px",marginBottom:"4px"}}>
              {["S","M","T","W","T","F","S"].map((d,i)=>(
                <div key={i} style={{textAlign:"center",fontSize:"9px",color:"#444",letterSpacing:"1px"}}>{d}</div>
              ))}
            </div>

            {/* Calendar grid */}
            <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:"4px"}}>
              {heatCells.map((dateStr,i)=>{
                if(!dateStr) return <div key={`e${i}`}/>;
                const isToday=dateStr===today;
                const habit=habits.find(h=>h.id===heatHabit);
                const bg=heatColor(dateStr);
                return (
                  <div key={dateStr} title={formatDateLabel(dateStr)}
                    onClick={()=>heatHabit&&toggleHabit(heatHabit,dateStr)}
                    style={{aspectRatio:"1",borderRadius:"4px",background:bg,border:isToday?"1px solid #FF6B35":"1px solid #1A1A1A",cursor:heatHabit?"pointer":"default",display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.15s"}}>
                    <span style={{fontSize:"8px",color:bg==="#1A1A1A"||bg==="transparent"?"#333":"#0D0D0D88"}}>
                      {new Date(dateStr+"T00:00:00").getDate()}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Legend */}
            <div style={{marginTop:"16px",display:"flex",alignItems:"center",gap:"8px"}}>
              <span style={{fontSize:"10px",color:"#444"}}>Less</span>
              {["#1A1A1A","#2A2020","#5A3020","#CC6030","#FF6B35"].map(c=>(
                <div key={c} style={{width:"14px",height:"14px",borderRadius:"3px",background:c}}/>
              ))}
              <span style={{fontSize:"10px",color:"#444"}}>More</span>
            </div>

            {/* Month stats */}
            {heatHabit && (()=>{
              const h=habits.find(x=>x.id===heatHabit);
              if(!h) return null;
              const done=monthDates.filter(d=>isCompleted(heatHabit,d)).length;
              const pct=Math.round((done/monthDates.length)*100);
              return (
                <div style={{marginTop:"20px",background:"#111",border:`1px solid ${h.color}33`,borderRadius:"8px",padding:"16px"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <div>
                      <div style={{fontSize:"11px",color:"#555",letterSpacing:"2px",marginBottom:"4px"}}>MONTH STATS</div>
                      <div style={{fontSize:"13px",color:"#ccc"}}>{h.emoji} {h.name}</div>
                    </div>
                    <div style={{textAlign:"right"}}>
                      <div style={{fontSize:"28px",fontWeight:"bold",color:h.color,lineHeight:1}}>{pct}%</div>
                      <div style={{fontSize:"10px",color:"#555"}}>{done}/{monthDates.length} days</div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </>
        )}

        {/* ══════════ REMINDERS ══════════ */}
        {activeTab==="reminders" && (
          <>
            <div style={{background:notifStatus==="granted"?"#4ECDC410":"#FF6B3510",border:`1px solid ${notifStatus==="granted"?"#4ECDC455":"#FF6B3555"}`,borderRadius:"8px",padding:"16px",marginBottom:"20px"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontSize:"11px",letterSpacing:"2px",color:notifStatus==="granted"?"#4ECDC4":"#FF6B35",marginBottom:"4px"}}>
                    {notifStatus==="granted"?"🔔 NOTIFICATIONS ON":notifStatus==="denied"?"🔕 BLOCKED":"🔕 NOTIFICATIONS OFF"}
                  </div>
                  <div style={{fontSize:"11px",color:"#555"}}>
                    {notifStatus==="granted"?"You'll be reminded at your set times.":notifStatus==="denied"?"Enable in browser settings.":"Turn on to get nudged for each habit."}
                  </div>
                </div>
                {notifStatus!=="granted"&&notifStatus!=="denied" && (
                  <button onClick={requestNotifications} style={{background:"#FF6B35",border:"none",borderRadius:"6px",color:"#0D0D0D",fontFamily:"inherit",fontSize:"11px",fontWeight:"bold",letterSpacing:"1px",padding:"8px 12px",cursor:"pointer",whiteSpace:"nowrap"}}>ENABLE</button>
                )}
              </div>
            </div>

            <div style={{fontSize:"10px",color:"#555",letterSpacing:"2px",marginBottom:"14px"}}>HABIT REMINDERS</div>

            {habits.length===0 && (
              <div style={{textAlign:"center",padding:"40px 0",color:"#444"}}>
                <div style={{fontSize:"32px",marginBottom:"10px"}}>🔔</div>
                <div style={{fontSize:"12px",letterSpacing:"2px"}}>NO HABITS YET</div>
              </div>
            )}

            <div style={{display:"flex",flexDirection:"column",gap:"10px"}}>
              {habits.map(h=>(
                <ReminderRow key={h.id} habit={h}
                  onUpdate={(id,reminder)=>{
                    pushUndo("update reminder");
                    setHabits(prev=>prev.map(x=>x.id===id?{...x,reminder}:x));
                    showToast(reminder?`🔔 Reminder set for ${fmt12(reminder)}`:"Reminder removed.");
                  }}
                />
              ))}
            </div>

            {habits.some(h=>h.reminder) && (
              <div style={{marginTop:"24px",padding:"16px",background:"#111",border:"1px solid #1E1E1E",borderRadius:"8px"}}>
                <div style={{fontSize:"10px",color:"#555",letterSpacing:"2px",marginBottom:"12px"}}>TODAY'S SCHEDULE</div>
                {habits.filter(h=>h.reminder).sort((a,b)=>a.reminder.localeCompare(b.reminder)).map(h=>{
                  const done=isCompleted(h.id);
                  return (
                    <div key={h.id} style={{display:"flex",alignItems:"center",gap:"10px",padding:"8px 0",borderBottom:"1px solid #1A1A1A"}}>
                      <span style={{fontSize:"15px"}}>{h.emoji}</span>
                      <span style={{flex:1,fontSize:"12px",color:done?"#555":"#999",textDecoration:done?"line-through":"none"}}>{h.name}</span>
                      <span style={{fontSize:"12px",fontWeight:"bold",color:done?"#444":h.color}}>{fmt12(h.reminder)}</span>
                      {done && <span style={{fontSize:"10px",color:"#4ECDC4"}}>✓</span>}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Bottom Bar ── */}
      <div style={{position:"fixed",bottom:0,left:0,right:0,background:"#0D0D0D",borderTop:"1px solid #1E1E1E",padding:"14px 20px",display:"flex",gap:"8px"}}>
        <button onClick={()=>{setShowAdd(true);setDeleteMode(false);}} style={{flex:1,background:"#FF6B35",border:"none",borderRadius:"6px",color:"#0D0D0D",fontFamily:"inherit",fontSize:"12px",fontWeight:"bold",letterSpacing:"2px",padding:"12px",cursor:"pointer"}}>+ ADD</button>
        <button onClick={()=>{setDeleteMode(d=>!d);setShowAdd(false);}} style={{background:deleteMode?"#FF444420":"#1A1A1A",border:`1px solid ${deleteMode?"#FF4444":"#2A2A2A"}`,borderRadius:"6px",color:deleteMode?"#FF4444":"#666",fontFamily:"inherit",fontSize:"12px",letterSpacing:"2px",padding:"12px 14px",cursor:"pointer"}}>{deleteMode?"DONE":"EDIT"}</button>
        <button onClick={exportCSV} style={{background:"#1A1A1A",border:"1px solid #2A2A2A",borderRadius:"6px",color:"#888",fontFamily:"inherit",fontSize:"12px",letterSpacing:"1px",padding:"12px 14px",cursor:"pointer"}} title="Export CSV">📥</button>
        {undoStack.length>0 && <button onClick={undo} style={{background:"#1A1A1A",border:"1px solid #2A2A2A",borderRadius:"6px",color:"#888",fontFamily:"inherit",fontSize:"12px",letterSpacing:"1px",padding:"12px 14px",cursor:"pointer"}} title="Undo">↩</button>}
      </div>

      {/* ── Add Modal ── */}
      {showAdd && (
        <div style={{position:"fixed",inset:0,background:"#000000CC",display:"flex",alignItems:"flex-end",zIndex:100}} onClick={e=>{if(e.target===e.currentTarget)setShowAdd(false);}}>
          <div style={{background:"#141414",borderTop:"1px solid #2A2A2A",borderRadius:"16px 16px 0 0",padding:"28px 24px 40px",width:"100%",maxWidth:"600px",margin:"0 auto",maxHeight:"90vh",overflowY:"auto"}}>
            <div style={{fontSize:"11px",letterSpacing:"3px",color:"#555",marginBottom:"20px"}}>NEW HABIT</div>

            <input placeholder="Name your habit..." value={newName} onChange={e=>setNewName(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addHabit()} autoFocus style={{...inputBase,marginBottom:"18px"}}/>

            <div style={{marginBottom:"16px"}}>
              <div style={{fontSize:"10px",color:"#555",letterSpacing:"2px",marginBottom:"10px"}}>PICK AN EMOJI</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:"8px"}}>
                {EMOJIS.map(em=>(
                  <button key={em} onClick={()=>setNewEmoji(em)} style={{background:newEmoji===em?"#2A2A2A":"transparent",border:newEmoji===em?"1px solid #444":"1px solid #1E1E1E",borderRadius:"6px",fontSize:"18px",padding:"6px 8px",cursor:"pointer"}}>{em}</button>
                ))}
              </div>
            </div>

            <div style={{marginBottom:"18px"}}>
              <div style={{fontSize:"10px",color:"#555",letterSpacing:"2px",marginBottom:"10px"}}>ACCENT COLOR</div>
              <div style={{display:"flex",gap:"8px",flexWrap:"wrap"}}>
                {COLORS.map(c=>(
                  <div key={c} onClick={()=>setNewColor(c)} style={{width:"28px",height:"28px",borderRadius:"50%",background:c,cursor:"pointer",border:newColor===c?"2px solid #F5F0E8":"2px solid transparent",transition:"border 0.15s"}}/>
                ))}
              </div>
            </div>

            <div style={{marginBottom:"22px"}}>
              <div style={{fontSize:"10px",color:"#555",letterSpacing:"2px",marginBottom:"10px"}}>DAILY REMINDER (OPTIONAL)</div>
              <input type="time" value={newReminder} onChange={e=>setNewReminder(e.target.value)} style={{...inputBase,colorScheme:"dark"}}/>
              <div style={{fontSize:"10px",color:"#444",marginTop:"6px"}}>{newReminder?`🔔 Reminder at ${fmt12(newReminder)}`:"No reminder — pick a time above"}</div>
            </div>

            <button onClick={addHabit} disabled={!newName.trim()} style={{width:"100%",background:newName.trim()?newColor:"#1A1A1A",border:"none",borderRadius:"6px",color:newName.trim()?"#0D0D0D":"#444",fontFamily:"inherit",fontSize:"12px",fontWeight:"bold",letterSpacing:"2px",padding:"14px",cursor:newName.trim()?"pointer":"not-allowed",transition:"background 0.2s"}}>
              ADD TO STACK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
