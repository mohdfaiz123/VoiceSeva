import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Volume2, FileText, Search, ShieldCheck, Waves, ArrowRight, CheckCircle2 } from "lucide-react";

const API = "/api";
const emptyForm = { name: "", phone: "", location: "", description: "" };

export default function App() {
  const [form, setForm] = useState(emptyForm);
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");
  const [statusResult, setStatusResult] = useState(null);
  const [statusError, setStatusError] = useState("");
  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.lang = "hi-IN";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let finalText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) finalText += event.results[i][0].transcript + " ";
      }
      if (finalText) setForm((old) => ({
        ...old, description: `${old.description} ${finalText}`.trim()
      }));
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    return () => recognition.stop();
  }, []);

  function update(field, value) {
    setForm((old) => ({ ...old, [field]: value }));
  }

  function toggleVoice() {
    if (!recognitionRef.current) {
      setError("Voice input is not supported in this browser. Please type your complaint.");
      return;
    }
    if (listening) {
      recognitionRef.current.stop();
      setListening(false);
    } else {
      setError("");
      recognitionRef.current.start();
      setListening(true);
    }
  }

  async function submitComplaint(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch(`${API}/complaints`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not submit complaint.");
      setResult(data);
      setForm(emptyForm);
    } catch (err) {
      setError(`${err.message} Make sure the application is running.`);
    } finally {
      setBusy(false);
    }
  }

  async function checkStatus(event) {
    event.preventDefault();
    setStatusError("");
    setStatusResult(null);
    try {
      const response = await fetch(`${API}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Unable to find complaint.");
      setStatusResult(data);
    } catch (err) {
      setStatusError(err.message);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-icon"><Waves size={22}/></span>VoiceSeva</a>
        <nav><a href="#how">How it works</a><a href="#status">Track complaint</a><span className="language">हिंदी | EN</span></nav>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span></span> CIVIC SERVICES, MADE ACCESSIBLE</div>
            <h1>Your voice.<br/><em>Your civic action.</em></h1>
            <p>Report local problems in your own words. Speak or type your complaint and let VoiceSeva help turn it into an actionable civic request.</p>
            <a className="primary-link" href="#report">Report an issue <ArrowRight size={17}/></a>
            <div className="trust"><ShieldCheck size={17}/> A simple prototype for easier access to civic services</div>
          </div>
          <div className="hero-art">
            <div className="orbit orbit-one"></div><div className="orbit orbit-two"></div>
            <div className="voice-card"><div className="mic-circle"><Mic size={38}/></div><div className="sound-bars"><i/><i/><i/><i/><i/><i/><i/></div><span>Speak naturally</span><small>आपकी आवाज़, आपकी शिकायत</small></div>
            <div className="floating-note note-one"><CheckCircle2 size={17}/> Easy complaint filing</div>
            <div className="floating-note note-two"><FileText size={17}/> Track with a reference ID</div>
          </div>
        </section>

        <section className="stats-strip" id="how">
          <div><strong>01</strong><span>Speak or type</span></div><div><strong>02</strong><span>Review your complaint</span></div><div><strong>03</strong><span>Get a reference ID</span></div><div><strong>04</strong><span>Track its status</span></div>
        </section>

        <section className="content-grid">
          <div className="panel report-panel" id="report">
            <div className="section-kicker">START A COMPLAINT</div>
            <h2>Tell us what happened</h2>
            <p className="muted">Share a few details. You can type your complaint or use voice input in Hindi.</p>
            <form onSubmit={submitComplaint}>
              <div className="form-row">
                <label>Your name<input required minLength="2" value={form.name} onChange={e=>update("name",e.target.value)} placeholder="Enter your name"/></label>
                <label>Mobile number<input required minLength="10" maxLength="15" value={form.phone} onChange={e=>update("phone",e.target.value)} placeholder="10-digit mobile number"/></label>
              </div>
              <label>Area / locality<input required value={form.location} onChange={e=>update("location",e.target.value)} placeholder="e.g. Sector 62, Noida"/></label>
              <div className="label-line"><label htmlFor="description">Describe the issue</label><span>Hindi or English</span></div>
              <div className={`voice-input ${listening ? "active" : ""}`}>
                <textarea id="description" required minLength="10" rows="5" value={form.description} onChange={e=>update("description",e.target.value)} placeholder="Example: There is a large pothole near the market and it is causing accidents..."/>
                <button className={`mic-button ${listening ? "recording" : ""}`} type="button" onClick={toggleVoice} aria-label="Start voice input">{listening ? <MicOff size={19}/> : <Mic size={19}/>}<span>{listening ? "Stop" : "Speak"}</span></button>
              </div>
              <div className="privacy-note"><ShieldCheck size={15}/> Please do not include passwords or sensitive personal information.</div>
              {error && <div className="error">{error}</div>}
              <button className="submit-button" disabled={busy}>{busy ? "Submitting..." : "Review & submit complaint"} <ArrowRight size={17}/></button>
            </form>
            {result && <div className="success-card"><CheckCircle2 size={23}/><div><strong>Complaint submitted successfully</strong><p>Your reference ID: <b>{result.reference}</b></p><p>{result.category} · {result.priority} priority</p><p>{result.summary}</p></div></div>}
          </div>

          <aside className="side-column">
            <div className="panel info-panel">
              <div className="icon-tile"><Volume2 size={22}/></div><h3>Designed around your voice</h3><p>Voice input helps people who find long forms difficult. You can also type at any time.</p>
              <ul><li>Hindi voice input</li><li>Automatic issue categorisation</li><li>Simple complaint reference</li></ul>
            </div>
            <div className="panel track-panel" id="status">
              <div className="section-kicker">ALREADY REPORTED?</div><h3>Track your complaint</h3><p className="muted">Enter the reference ID you received after submission.</p>
              <form onSubmit={checkStatus}>
                <label>Complaint reference<input required value={reference} onChange={e=>setReference(e.target.value)} placeholder="e.g. VS-A1B2C3D4"/></label>
                <button className="track-button">Check status <Search size={16}/></button>
              </form>
              {statusError && <div className="error">{statusError}</div>}
              {statusResult && <div className="status-result"><strong>{statusResult.status}</strong><span>{statusResult.category} · {statusResult.priority}</span><p>{statusResult.summary}</p></div>}
            </div>
          </aside>
        </section>
      </main>
      <footer><a className="brand" href="#"><span className="brand-icon"><Waves size={18}/></span>VoiceSeva</a><span>Prototype · Built for Bharat</span><span>Making civic access simpler, one voice at a time.</span></footer>
    </div>
  );
}
