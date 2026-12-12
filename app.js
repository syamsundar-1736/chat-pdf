pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
const $ = (id) => document.getElementById(id);
const say = (t, type = "") => { $("msg").textContent = t; $("msg").className = type; };
const nice = (e) => {
  const m = (e && e.message) || String(e);
  if (/503|UNAVAILABLE|high demand/i.test(m))
    return "Google AI is busy right now. Wait a few seconds and press Ask again.";
  if (/failed to send a request to the edge function/i.test(m))
    return "Cannot reach the pdf-chat function. In Supabase > Edge Functions: make sure it is deployed with the exact name pdf-chat and that Verify JWT is OFF.";
  return /failed to fetch|networkerror|load failed/i.test(m)
    ? "Cannot reach Supabase. Check SUPABASE_URL in config.js, your internet, and that the project is not paused."
    : m;
};

if (!CONFIGURED) {
  const w = $("setupWarn");
  w.hidden = false;
  w.textContent = "Setup needed: open config.js and paste your real Supabase Project URL and anon key (Supabase > Project Settings > API), then refresh.";
}

function show(page) {
  for (const p of ["home", "upload", "chat", "help"]) $(p).hidden = p !== page;
  document.querySelectorAll("[data-page]").forEach((b) => b.classList.toggle("active", b.dataset.page === page));
  say("");
}
document.querySelectorAll("[data-page]").forEach((b) => (b.onclick = () => show(b.dataset.page)));

$("auth").onsubmit = async (e) => {
  e.preventDefault();
  const email = $("email").value.trim();
  const password = $("password").value;
  if (!CONFIGURED) return say("Fill in config.js with your Supabase URL and anon key first.", "error");
  if (!email || !password) return say("Enter your email and password.", "error");
  if (password.length < 6) return say("Password must be at least 6 characters.", "error");
  const signup = e.submitter?.value === "signup";
  $("loginBtn").disabled = $("signupBtn").disabled = true;
  say(signup ? "Creating account..." : "Logging in...");
  try {
    const creds = { email, password };
    const { data, error } = signup ? await db.auth.signUp(creds) : await db.auth.signInWithPassword(creds);
    if (error) say(error.message, "error");
    else if (signup && !data.session) say("Check your email to confirm, then log in.", "ok");
    else say("");
  } catch (err) {
    say(nice(err), "error");
  }
  $("loginBtn").disabled = $("signupBtn").disabled = false;
};
$("logout").onclick = () => db.auth.signOut();

db.auth.onAuthStateChange((event, session) => {
  $("auth").hidden = !!session;
  $("app").hidden = !session;
  if (!session) { $("docs").replaceChildren(); $("pick").replaceChildren(); $("log").replaceChildren(); show("home"); }
  else if (event !== "TOKEN_REFRESHED") setTimeout(loadDocs, 0);
});

async function call(body) {
  const { data, error } = await db.functions.invoke("pdf-chat", { body });
  if (error) {
    const detail = await error.context?.text?.().catch(() => "");
    throw new Error(`${error.context?.status ?? ""} ${detail || error.message}`);
  }
  return data;
}

async function loadDocs() {
  const { data, error } = await db.from("documents").select("id,name").order("id", { ascending: false });
  if (error) return say(error.message, "error");
  $("pick").replaceChildren(...data.map((d) => new Option(d.name, d.id)));
  if (!data.length) {
    const e = document.createElement("div");
    e.className = "empty";
    e.textContent = "No PDFs yet. Open Upload PDF to add one.";
    $("docs").replaceChildren(e);
    return;
  }
  $("docs").replaceChildren(...data.map((d) => {
    const div = document.createElement("div");
    div.className = "doc";
    const del = document.createElement("button");
    del.textContent = "Delete";
    del.className = "danger";
    del.onclick = async () => {
      const r = await db.from("documents").delete().eq("id", d.id);
      if (r.error) return say(r.error.message, "error");
      $("log").replaceChildren();
      loadDocs();
    };
    const name = document.createElement("span");
    name.textContent = d.name;
    div.append(name, del);
    return div;
  }));
}
$("pick").onchange = () => $("log").replaceChildren();

$("uploadBtn").onclick = async () => {
  const file = $("file").files[0];
  if (!file) return say("Choose a PDF first.", "error");
  $("uploadBtn").disabled = true;
  let docId;
  try {
    say("Reading PDF...");
    const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
    let text = "";
    for (let i = 1; i <= pdf.numPages; i++) {
      const content = await (await pdf.getPage(i)).getTextContent();
      text += content.items.map((x) => x.str).join(" ") + "\n";
    }
    if (!text.trim()) throw new Error("No text found. Scanned PDFs are not supported.");
    const chunks = [];
    for (let i = 0; i < text.length; i += 1300) chunks.push(text.slice(i, i + 1500));
    if (chunks.length > 80) throw new Error("PDF is too large. Try a shorter one (about 30 pages).");
    const doc = await db.from("documents").insert({ name: file.name }).select().single();
    if (doc.error) throw doc.error;
    docId = doc.data.id;
    for (let i = 0; i < chunks.length; i += 10) {
      say(`Processing ${i + 1} of ${chunks.length}...`);
      await call({ action: "index", documentId: docId, chunks: chunks.slice(i, i + 10) });
    }
    await loadDocs();
    say("Uploaded! Open Chat to ask questions.", "ok");
  } catch (e) {
    if (docId) await db.from("documents").delete().eq("id", docId);
    say(nice(e), "error");
  }
  $("uploadBtn").disabled = false;
};

function bubble(t, who) {
  const d = document.createElement("div");
  d.className = "bubble " + who;
  d.textContent = t;
  $("log").append(d);
  $("log").scrollTop = $("log").scrollHeight;
}

$("ask").onsubmit = async (e) => {
  e.preventDefault();
  const documentId = Number($("pick").value);
  if (!documentId) return say("Upload a PDF first.", "error");
  const question = $("q").value;
  $("askBtn").disabled = true;
  bubble(question, "me");
  say("Thinking...");
  try {
    const { answer } = await call({ action: "ask", documentId, question });
    bubble((answer || "").trim() || "No answer came back. Try asking again.", "ai");
    $("q").value = "";
    say("");
  } catch (err) { say(nice(err), "error"); }
  $("askBtn").disabled = false;
};