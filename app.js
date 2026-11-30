(() => {
  const cfg = window.SCHOOLCARE_CONFIG || {};
  const $ = (s) => document.querySelector(s);
  const supabaseLib = window.supabase;
  let db = null, currentUser = null, profile = null, activePage = "dashboard", chart = null;
  let activeRows = [], activeTable = "", editingId = null, tableSearch = "";

  const navGroups = [
    {label:"OVERVIEW",items:[["dashboard","Overview","◫",["admin","guidance_counselor","prefect","teacher","principal","registrar"]]]},
    {label:"STUDENT SERVICES",items:[["students","Student records","♙",["admin","guidance_counselor","prefect","teacher","principal","registrar"]],["referrals","Student referrals","↗",["admin","guidance_counselor","teacher","principal"]],["appointments","Counseling appointments","◷",["admin","guidance_counselor"]],["sessions","Counseling sessions","♡",["admin","guidance_counselor"]],["conferences","Parent conferences","▤",["admin","guidance_counselor","prefect","principal"]],["interventions","Interventions","✧",["admin","guidance_counselor","prefect","principal"]]]},
    {label:"DISCIPLINE",items:[["incidents","Incident reports","⚑",["admin","prefect","principal","teacher"]],["cases","Disciplinary cases","▣",["admin","prefect","principal"]],["actions","Disciplinary actions","✓",["admin","prefect","principal"]],["violations","Violation directory","⚠",["admin","prefect","principal"]]]},
    {label:"ADMINISTRATION",items:[["staff","User management","♧",["admin"]],["notifications","Notifications","◉",["admin","guidance_counselor","prefect","teacher","principal","registrar"]],["audit","Audit log","☷",["admin"]]]}
  ];

  const modules = {
    students:{table:"students",title:"Student records",desc:"Maintain accurate student profiles, enrollment details, and guardian contacts.",primary:"Add student",search:"Search by student name or number",fields:[
      ["student_number","Student number","text",true],["lrn","Learner reference number (LRN)","text"],["first_name","First name","text",true],["middle_name","Middle name","text"],["last_name","Last name","text",true],["suffix","Suffix","text"],["sex","Sex","select",false,["Male","Female","Other"]],["birth_date","Birth date","date"],["grade_level_id","Grade level ID","text"],["section_id","Section ID","text"],["school_year","School year","text"],["address","Address","textarea"],["parent_guardian_name","Parent / guardian","text"],["parent_guardian_contact","Guardian contact","tel"],["parent_guardian_email","Guardian email","email"],["enrollment_status","Enrollment status","select",false,["Enrolled","Transferred","Graduated","Dropped"]]
    ],columns:["student_number","first_name","last_name","grade_level_id","section_id","enrollment_status"]},
    incidents:{table:"incident_reports",title:"Incident reports",desc:"Record reported incidents and monitor their review status.",primary:"New incident",fields:[["incident_number","Incident number","text",true],["student_id","Student ID","text",true],["violation_id","Violation ID","text"],["reported_by","Reported by profile ID","text",true],["incident_date","Incident date","date",true],["incident_time","Incident time","time"],["incident_location","Location","text"],["description","Incident description","textarea",true],["witnesses","Witnesses","textarea"],["initial_action","Initial action taken","textarea"],["status","Status","select",false,["Submitted","Under Review","Referred","Resolved","Dismissed"]]],columns:["incident_number","student_id","incident_date","incident_location","status"]},
    cases:{table:"disciplinary_cases",title:"Disciplinary cases",desc:"Track case assignments, investigation, findings, and resolution.",primary:"Create case",fields:[["case_number","Case number","text",true],["incident_id","Incident ID","text"],["student_id","Student ID","text",true],["assigned_to","Assigned staff profile ID","text"],["case_description","Case description","textarea"],["investigation_notes","Investigation notes","textarea"],["findings","Findings","textarea"],["resolution","Resolution","textarea"],["status","Status","select",false,["Open","Under Investigation","Pending Conference","Pending Action","Resolved","Dismissed"]]],columns:["case_number","student_id","assigned_to","status","opened_at"]},
    actions:{table:"disciplinary_actions",title:"Disciplinary actions",desc:"Assign, monitor, and document follow-through on case actions.",primary:"Add action",fields:[["case_id","Case ID","text",true],["action_type","Action type","text",true],["description","Description","textarea"],["assigned_by","Assigned by profile ID","text"],["assigned_date","Assigned date","date"],["due_date","Due date","date"],["status","Status","select",false,["Pending","In Progress","Completed","Cancelled"]],["parent_notified","Parent notified","select",false,["false","true"]]],columns:["case_id","action_type","assigned_date","due_date","status"]},
    referrals:{table:"student_referrals",title:"Student referrals",desc:"Coordinate referrals to guidance and other student support services.",primary:"New referral",fields:[["referral_number","Referral number","text",true],["student_id","Student ID","text",true],["referred_by","Referred by profile ID","text",true],["assigned_counselor","Assigned counselor profile ID","text"],["referral_type","Referral type","text",true],["reason","Reason for referral","textarea",true],["urgency","Urgency","select",false,["Low","Normal","High","Urgent"]],["status","Status","select",false,["Pending","Assigned","In Progress","Completed","Cancelled"]]],columns:["referral_number","student_id","referral_type","urgency","status","created_at"]},
    appointments:{table:"counseling_appointments",title:"Counseling appointments",desc:"Schedule student counseling appointments and follow-up sessions.",primary:"Schedule appointment",fields:[["student_id","Student ID","text",true],["counselor_id","Counselor profile ID","text",true],["referral_id","Referral ID","text"],["appointment_date","Appointment date and time","datetime-local",true],["appointment_type","Appointment type","text"],["purpose","Purpose","textarea"],["status","Status","select",false,["Scheduled","Completed","Cancelled","No Show"]]],columns:["student_id","counselor_id","appointment_date","appointment_type","status"]},
    sessions:{table:"counseling_sessions",title:"Counseling sessions",desc:"Restricted counseling documentation. Only records allowed by your database policies will appear.",primary:"Record session",sensitive:true,fields:[["student_id","Student ID","text",true],["counselor_id","Counselor profile ID","text",true],["appointment_id","Appointment ID","text"],["session_date","Session date","date",true],["session_type","Session type","text"],["private_notes","Confidential session notes","textarea"],["assessment","Assessment","textarea"],["recommendations","Recommendations","textarea"],["follow_up_date","Follow-up date","date"]],columns:["student_id","counselor_id","session_date","session_type","follow_up_date"]},
    conferences:{table:"parent_conferences",title:"Parent conferences",desc:"Document parent and guardian conferences, attendance, and follow-up.",primary:"Schedule conference",fields:[["student_id","Student ID","text",true],["case_id","Case ID","text"],["scheduled_at","Scheduled date and time","datetime-local",true],["purpose","Purpose","textarea"],["attendees","Attendees","textarea"],["meeting_notes","Meeting notes","textarea"],["parent_acknowledged","Parent acknowledged","select",false,["false","true"]],["status","Status","select",false,["Scheduled","Completed","Cancelled"]]],columns:["student_id","case_id","scheduled_at","purpose","status"]},
    interventions:{table:"student_interventions",title:"Student interventions",desc:"Plan support activities, monitor progress, and record outcomes.",primary:"Create intervention",fields:[["student_id","Student ID","text",true],["case_id","Case ID","text"],["assigned_by","Assigned by profile ID","text"],["intervention_type","Intervention type","text",true],["objectives","Objectives","textarea"],["action_plan","Action plan","textarea"],["start_date","Start date","date"],["target_date","Target date","date"],["progress_notes","Progress notes","textarea"],["status","Status","select",false,["Planned","In Progress","Completed","On Hold"]]],columns:["student_id","intervention_type","start_date","target_date","status"]},
    staff:{table:"profiles",title:"User management",desc:"Review staff profiles and assigned system roles. Account provisioning is managed through Supabase Auth.",primary:null,fields:[["full_name","Full name","text",true],["email","Email","email"],["role","Role","select",true,["admin","guidance_counselor","prefect","teacher","principal","registrar"]],["is_active","Active account","select",true,["true","false"]]],columns:["full_name","email","role","is_active","created_at"]},
    violations:{table:"violations",title:"Violation directory",desc:"Maintain the school's violation reference list and severity levels.",primary:"Add violation",fields:[["violation_code","Violation code","text"],["violation_name","Violation name","text",true],["description","Description","textarea"],["severity","Severity","select",true,["Minor","Major","Serious"]],["is_active","Active","select",false,["true","false"]]],columns:["violation_code","violation_name","severity","is_active"]},
    notifications:{table:"notifications",title:"Notifications",desc:"View alerts and updates assigned to your account.",primary:null,fields:[],columns:["title","message","notification_type","is_read","created_at"]},
    audit:{table:"audit_logs",title:"Audit log",desc:"Review recorded system activity. Audit entries are read-only in this interface.",primary:null,readOnly:true,fields:[],columns:["actor_id","action","table_name","record_id","created_at"]}
  };

  const label = (s) => String(s||"").replaceAll("_"," ").replace(/\b\w/g,c=>c.toUpperCase());
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const short = (v,n=42) => {const s=String(v??"");return s.length>n?s.slice(0,n)+"…":s};
  const toast = (msg,error=false) => {const el=document.createElement("div");el.className="toast"+(error?" error":"");el.textContent=msg;$("#toast-region").append(el);setTimeout(()=>el.remove(),3600)};
  const dateFmt = (v) => {if(!v)return "—";const d=new Date(v);return isNaN(d)?String(v):d.toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})};
  const statusClass = (v) => {const s=String(v||"").toLowerCase();if(["resolved","completed","enrolled","active","read"].includes(s))return"green";if(["urgent","serious","dismissed","dropped","cancelled"].includes(s))return"red";if(["pending","submitted","under review","in progress","open","assigned"].includes(s))return"amber";return"blue"};
  const pretty = (key,val) => {if(val===null||val===undefined||val==="")return "—";if(typeof val==="boolean")return val?"Yes":"No";if(/_at$|_date$/.test(key))return dateFmt(val);if(key==="status"||key==="severity"||key==="enrollment_status"||key==="urgency")return `<span class="status-pill ${statusClass(val)}">${esc(val)}</span>`;return esc(short(val,55))};

  function showAuth(){ $("#auth-screen").hidden=false;$("#app-shell").hidden=true; }
  function showApp(){ $("#auth-screen").hidden=true;$("#app-shell").hidden=false; }
  function roleCanSee(roles){return !profile||roles.includes(profile.role);}
  function renderNav(){
    const nav=$("#main-nav");nav.innerHTML="";
    navGroups.forEach(group=>{
      const items=group.items.filter(x=>roleCanSee(x[3]));
      if(!items.length)return;
      const h=document.createElement("div");h.className="nav-group";h.textContent=group.label;nav.append(h);
      items.forEach(([id,name,icon])=>{const b=document.createElement("button");b.className="nav-item"+(activePage===id?" active":"");b.innerHTML=`<span class="nav-icon">${icon}</span><span>${name}</span>`;b.onclick=()=>navigate(id);nav.append(b);});
    });
  }
  function navigate(page){activePage=page;$("#sidebar").classList.remove("open");renderNav();if(page==="dashboard")renderDashboard();else renderModule(page);}

  async function loadProfile(user){
    const {data,error}=await db.from("profiles").select("*").eq("id",user.id).maybeSingle();
    if(error)throw error;
    if(!data)throw new Error("Your account has no matching staff profile. Ask the administrator to create or link your profile.");
    if(data.is_active===false)throw new Error("This staff account is inactive. Contact the administrator.");
    return data;
  }
  async function startSession(user){
    currentUser=user;profile=await loadProfile(user);
    $("#user-name").textContent=profile.full_name||user.email;$("#user-role").textContent=label(profile.role);$("#user-avatar").textContent=(profile.full_name||user.email||"U").trim().charAt(0).toUpperCase();
    showApp();renderNav();await renderDashboard();
  }
  async function signOut(){await db.auth.signOut();currentUser=null;profile=null;showAuth();}

  function heading(title,desc,actions=""){
    $("#breadcrumb-current").textContent=title;
    $("#page-heading").innerHTML=`<div><div class="eyebrow">SCHOOLCARE WORKSPACE</div><h1>${esc(title)}</h1><p>${esc(desc)}</p></div><div class="heading-actions">${actions}</div>`;
  }
  async function count(table,query=(q)=>q){let q=db.from(table).select("*",{count:"exact",head:true});q=query(q);const {count:c,error}=await q;if(error)throw error;return c||0;}
  async function safeCount(table){try{return await count(table)}catch(e){console.warn(table,e.message);return "—"}}
  async function renderDashboard(){
    activePage="dashboard";renderNav();heading("Good day, "+(profile.full_name||"there").split(" ")[0],"Here's a snapshot of student support and discipline activity.",`<button class="btn btn-outline" id="dashboard-refresh">↻ Refresh</button>`);
    $("#page-body").innerHTML=`<div class="notice-banner">Welcome to your school support workspace. Information shown here is limited by your assigned role and Supabase Row Level Security policies.</div><div class="stats-grid" id="dashboard-stats"><div class="stat-card"><span class="muted">Loading overview…</span></div></div><div class="dashboard-grid"><div class="panel"><div class="panel-head"><div><h3>Student support overview</h3><p>Current records available to your account</p></div></div><div class="chart-wrap"><canvas id="overview-chart"></canvas></div></div><div class="panel"><div class="panel-head"><div><h3>Quick access</h3><p>Common tasks for your role</p></div></div><div class="activity-list" id="quick-links"></div></div></div><div class="panel"><div class="panel-head"><div><h3>Recent activity</h3><p>Latest entries visible to your account</p></div><button class="text-action" id="view-audit">View audit log →</button></div><div id="recent-activity" class="activity-list"><div class="empty-state">Loading activity…</div></div></div>`;
    $("#dashboard-refresh").onclick=renderDashboard;$("#view-audit").onclick=()=>navigate("audit");
    const tiles=[["Students","students","♙"],["Incident reports","incident_reports","⚑"],["Open cases","disciplinary_cases","▣"],["Guidance referrals","student_referrals","↗"],["Appointments","counseling_appointments","◷"],["Interventions","student_interventions","✧"]];
    const visible=tiles.filter((t)=>t[1]!=="incident_reports"||roleCanSee(["admin","prefect","principal","teacher"])).filter((t)=>t[1]!=="counseling_appointments"||roleCanSee(["admin","guidance_counselor"]));
    const counts=await Promise.all(visible.map(t=>safeCount(t[1])));
    $("#dashboard-stats").innerHTML=visible.slice(0,4).map((t,i)=>`<div class="stat-card"><div class="stat-top"><span class="stat-label">${t[0]}</span><span class="stat-icon">${t[2]}</span></div><div class="stat-value">${counts[i]}</div><div class="stat-foot">Records accessible to your account</div></div>`).join("");
    const qlinks=[["Add a student","students","＋"],["Record an incident","incidents","⚑"],["Create a referral","referrals","↗"],["Schedule an appointment","appointments","◷"]].filter(x=>modules[x[1]]&&roleCanSee(navGroups.flatMap(g=>g.items).find(i=>i[0]===x[1])?.[3]||[]));
    $("#quick-links").innerHTML=qlinks.map(x=>`<button class="activity-item quick-link" data-page="${x[1]}" style="border:0;background:white;text-align:left;width:100%;cursor:pointer"><span class="activity-dot"></span><span class="activity-copy"><strong>${x[0]}</strong><span>Open module <b style="color:#2868d7">→</b></span></span></button>`).join("");
    document.querySelectorAll(".quick-link").forEach(b=>b.onclick=()=>navigate(b.dataset.page));
    const chartValues=tiles.slice(0,4).map((t,i)=>({label:t[0],value:counts[tiles.slice(0,4).findIndex(x=>x[1]===t[1])]??0}));
    if(chart)chart.destroy();const ctx=$("#overview-chart");
    if(ctx&&window.Chart){chart=new Chart(ctx,{type:"bar",data:{labels:chartValues.map(x=>x.label),datasets:[{data:chartValues.map(x=>typeof x.value==="number"?x.value:0),backgroundColor:["#2868d7","#68a6e9","#42b6a3","#e6b75e"],borderRadius:7,maxBarThickness:34}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false},ticks:{font:{size:10}}},y:{beginAtZero:true,ticks:{precision:0,font:{size:10}},grid:{color:"#edf1f5"}}}}});}
    try{const {data,error}=await db.from("audit_logs").select("*").order("created_at",{ascending:false}).limit(5);if(error)throw error;$("#recent-activity").innerHTML=data.length?data.map(x=>`<div class="activity-item"><span class="activity-dot"></span><div class="activity-copy"><strong>${esc(label(x.action||"Activity"))} · ${esc(x.table_name||"record")}</strong><span>${esc(x.details||"System activity recorded")} · ${dateFmt(x.created_at)}</span></div></div>`).join(""):`<div class="empty-state">No recent activity is available.</div>`;}catch(e){$("#recent-activity").innerHTML=`<div class="empty-state">Activity is unavailable under your current permissions.</div>`;}
  }

  async function renderModule(key){
    const m=modules[key];if(!m)return;
    activePage=key;activeTable=m.table;tableSearch="";heading(m.title,m.desc,`${m.primary?`<button class="btn btn-primary" id="add-record">＋ ${esc(m.primary)}</button>`:""}${key==="students"?'<label class="btn btn-outline" for="excel-import">⇧ Import Excel</label><input id="excel-import" type="file" accept=".xlsx,.xls,.csv" hidden>':""}`);
    const privacy=m.sensitive?`<div class="notice-banner danger-note"><strong>Confidential information.</strong> Counseling notes are sensitive student records. This screen does not override database permissions; only rows permitted by your RLS policies can be accessed. Use school-approved devices and follow your institution's retention and consent rules.</div>`:"";
    const readonly=m.readOnly||key==="notifications";
    $("#page-body").innerHTML=`${privacy}${key==="students"?'<p class="module-note">Excel import expects column headers matching the database fields (for example: student_number, first_name, last_name). Grade and section references must be valid UUIDs.</p>':""}<div class="table-card"><div class="table-toolbar"><div class="toolbar-search"><span class="search-symbol">⌕</span><input id="table-search" placeholder="${esc(m.search||"Search records…")}"></div><div class="toolbar-right"><button class="btn btn-outline" id="reload-table">↻ Refresh</button>${!readonly?'<span class="tiny muted">Create and update are subject to your role permissions.</span>':""}</div></div><div class="table-wrap" id="module-table"><div class="empty-state">Loading records…</div></div><div class="table-footer"><span id="row-count">Loading…</span><span>Live data · Supabase</span></div></div>`;
    $("#reload-table").onclick=()=>loadModuleRows(key);
    $("#table-search").addEventListener("input",e=>{tableSearch=e.target.value.toLowerCase();renderTable(key,activeRows)});
    if(m.primary)$("#add-record").onclick=()=>openRecordDialog(key);
    if(key==="students")$("#excel-import").addEventListener("change",importStudents);
    await loadModuleRows(key);
  }
  async function loadModuleRows(key){
    const m=modules[key];activeTable=m.table;$("#module-table").innerHTML='<div class="empty-state">Loading records…</div>';
    try{let q=db.from(m.table).select("*").order("created_at",{ascending:false}).limit(250);const {data,error}=await q;if(error)throw error;activeRows=data||[];renderTable(key,activeRows);}
    catch(e){$("#module-table").innerHTML=`<div class="empty-state">Unable to load records: ${esc(e.message)}<br><br>Check your RLS policies and table permissions.</div>`;$("#row-count").textContent="No records loaded";}
  }
  function renderTable(key,rows){
    const m=modules[key];const cols=m.columns||[];const filtered=rows.filter(row=>!tableSearch||Object.values(row).some(v=>String(v??"").toLowerCase().includes(tableSearch)));
    const th=cols.map(c=>`<th>${esc(label(c))}</th>`).join("");
    const body=filtered.map(row=>`<tr>${cols.map((c,i)=>`<td class="${i===0?"primary-cell":""}">${pretty(c,row[c])}</td>`).join("")}<td><div class="row-actions">${key==="notifications"?`<button class="text-action" data-read="${esc(row.id)}">${row.is_read?"Read":"Mark read"}</button>`:m.readOnly?"<span class='secondary-cell'>Read only</span>":`<button class="text-action" data-edit="${esc(row.id)}">Edit</button><button class="text-action" data-delete="${esc(row.id)}" style="color:#c45656">Delete</button>`}</div></td></tr>`).join("");
    $("#module-table").innerHTML=filtered.length?`<table><thead><tr>${th}<th>Actions</th></tr></thead><tbody>${body}</tbody></table>`:`<div class="empty-state">${rows.length?"No records match your search.":"No records found for this module."}</div>`;
    $("#row-count").textContent=`Showing ${filtered.length} of ${rows.length} records`;
    document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>openRecordDialog(key,b.dataset.edit));
    document.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteRecord(key,b.dataset.delete));
    document.querySelectorAll("[data-read]").forEach(b=>b.onclick=()=>markRead(b.dataset.read));
  }

  function openRecordDialog(key,id=null){
    const m=modules[key];editingId=id;const row=id?activeRows.find(x=>x.id===id):null;
    $("#dialog-kicker").textContent=key.toUpperCase();$("#dialog-title").textContent=id?"Edit "+m.title.slice(0,-1):m.primary||"Add record";$("#save-record").textContent=id?"Save changes":"Save record";
    $("#record-fields").innerHTML=m.fields.map(([name,title,type,required,options])=>{
      const val=row?.[name]??"";let control="";
      if(type==="textarea")control=`<textarea name="${name}" ${required?"required":""}>${esc(val)}</textarea>`;
      else if(type==="select")control=`<select name="${name}" ${required?"required":""}><option value="">Select…</option>${options.map(o=>`<option value="${esc(o)}" ${String(val)===o?"selected":""}>${esc(label(o))}</option>`).join("")}</select>`;
      else control=`<input name="${name}" type="${type}" value="${esc(val)}" ${required?"required":""}>`;
      const full=["textarea"].includes(type)?"full":"";
      return `<label class="${full}">${esc(title)}${required?" *":""}${control}</label>`;
    }).join("");
    $("#record-dialog").showModal();
  }
  $("#cancel-record").onclick=()=>$("#record-dialog").close();
  $("#record-form").addEventListener("submit",async e=>{
    e.preventDefault();const key=activePage,m=modules[key];const fd=new FormData(e.currentTarget),payload={};
    m.fields.forEach(([name,,type])=>{let v=fd.get(name);if(v===""||v===null)return;if(type==="select"&&["true","false"].includes(v))v=v==="true";payload[name]=v;});
    if(!editingId){
      if(key==="incidents"&& !payload.incident_number)payload.incident_number="INC-"+Date.now();
      if(key==="cases"&& !payload.case_number)payload.case_number="CASE-"+Date.now();
      if(key==="referrals"&& !payload.referral_number)payload.referral_number="REF-"+Date.now();
    }
    try{
      let result;if(editingId)result=await db.from(m.table).update(payload).eq("id",editingId);else result=await db.from(m.table).insert(payload);
      if(result.error)throw result.error;$("#record-dialog").close();toast(editingId?"Record updated.":"Record created.");await loadModuleRows(key);
    }catch(err){toast(err.message||"Unable to save record.",true);}
  });
  async function deleteRecord(key,id){
    if(!confirm("Delete this record? This action may be permanent and may be restricted by database policies."))return;
    try{const {error}=await db.from(modules[key].table).delete().eq("id",id);if(error)throw error;toast("Record deleted.");await loadModuleRows(key);}catch(e){toast(e.message,true);}
  }
  async function markRead(id){try{const {error}=await db.from("notifications").update({is_read:true}).eq("id",id);if(error)throw error;toast("Notification updated.");await loadModuleRows("notifications");}catch(e){toast(e.message,true);}}

  async function importStudents(e){
    const file=e.target.files?.[0];if(!file)return;
    try{
      const data=await file.arrayBuffer();const wb=XLSX.read(data,{type:"array"});const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:""});
      if(!rows.length)throw new Error("The selected file has no data rows.");
      const required=["student_number","first_name","last_name"];const missing=required.filter(k=>!(k in rows[0]));if(missing.length)throw new Error("Missing required columns: "+missing.join(", "));
      const allowed=modules.students.fields.map(f=>f[0]);const payload=rows.map(r=>Object.fromEntries(Object.entries(r).filter(([k,v])=>allowed.includes(k)&&v!=="")));
      const {error}=await db.from("students").upsert(payload,{onConflict:"student_number"});if(error)throw error;toast(`${payload.length} student row(s) imported.`);await loadModuleRows("students");
    }catch(err){toast(err.message||"Import failed.",true);}finally{e.target.value="";}
  }

  async function boot(){
    if(!supabaseLib||!cfg.SUPABASE_URL||!cfg.SUPABASE_PUBLISHABLE_KEY){$("#login-error").hidden=false;$("#login-error").textContent="Supabase configuration is missing. Check config.js.";return;}
    db=supabaseLib.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);
    $("#login-form").addEventListener("submit",async e=>{
      e.preventDefault();const btn=e.submitter;btn.disabled=true;btn.textContent="Signing in…";$("#login-error").hidden=true;
      try{const {data,error}=await db.auth.signInWithPassword({email:$("#login-email").value.trim(),password:$("#login-password").value});if(error)throw error;await startSession(data.user);}
      catch(err){$("#login-error").hidden=false;$("#login-error").textContent=err.message||"Unable to sign in.";if(currentUser)await db.auth.signOut();}
      finally{btn.disabled=false;btn.innerHTML='Sign in <span>→</span>';}
    });
    $("#signout-btn").onclick=signOut;$("#refresh-btn").onclick=()=>activePage==="dashboard"?renderDashboard():renderModule(activePage);
    $("#notification-shortcut").onclick=()=>navigate("notifications");$("#mobile-menu").onclick=()=>$("#sidebar").classList.toggle("open");
    db.auth.onAuthStateChange(async(_event,session)=>{if(session?.user&&!profile){try{await startSession(session.user);}catch(e){toast(e.message,true);await db.auth.signOut();showAuth();}}else if(!session){profile=null;currentUser=null;showAuth();}});
    const {data:{session}}=await db.auth.getSession();if(session?.user){try{await startSession(session.user);}catch(e){toast(e.message,true);await db.auth.signOut();showAuth();}}else showAuth();
  }
  boot();
})();