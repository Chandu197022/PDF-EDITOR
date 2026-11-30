import { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  FileText, Upload, Search, Replace, Combine, Scissors,
  RotateCw, Download, ShieldCheck, ChevronLeft, ChevronRight,
  LoaderCircle, CheckCircle2, AlertCircle, Trash2, Sparkles,
  LogOut, UserCircle, Mail, Lock
} from "lucide-react";

import PdfCanvas from "./components/PdfCanvas";
import {
  inspectPdf,
  replacePdfText,
  transformPdf,
  saveBlob,
  healthCheck
} from "./services/api";

// SUPABASE CONNECTION
const supabase = createClient(
  "https://hvbwlbojzykqdejouzvp.supabase.co",
  "sb_publishable_WA9-vBIQj2HOflZ-TFPK8A_RddtpIgM"
);
// BACKEND API URL
const API_BASE = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

// AUTHENTICATION COMPONENT
function Auth() {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const card = {
    width: "100%",
    maxWidth: "420px",
    padding: "35px",
    background: "#ffffff",
    borderRadius: "18px",
    boxShadow: "0 15px 50px rgba(0,0,0,0.08)",
    boxSizing: "border-box"
  };

  const inputStyle = {
    width: "100%",
    padding: "13px",
    border: "1px solid #ddd",
    borderRadius: "8px",
    boxSizing: "border-box",
    fontSize: "14px",
    outlineColor: "#5548cf"
  };

  const buttonStyle = {
    width: "100%",
    padding: "13px",
    border: "none",
    borderRadius: "8px",
    background: "#5548cf",
    color: "white",
    fontWeight: "bold",
    cursor: "pointer",
    fontSize: "14px"
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin
          }
        });

        if (error) throw error;

        setMessage({
          type: "success",
          text: data.session
            ? "Account created successfully!"
            : "Account created! Please check your email to confirm your account."
        });

      } else if (mode === "forgot") {
        const { error } =
          await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin
          });

        if (error) throw error;

        setMessage({
          type: "success",
          text: "Password reset link sent to your email."
        });

      } else {
        const { error } =
          await supabase.auth.signInWithPassword({
            email,
            password
          });

        if (error) throw error;
      }

    } catch (error) {
      setMessage({
        type: "error",
        text: error.message
      });
    } finally {
      setBusy(false);
    }
  }

  async function googleLogin() {
    setBusy(true);
    setMessage(null);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin
      }
    });

    if (error) {
      setMessage({
        type: "error",
        text: error.message
      });
      setBusy(false);
    }
  }

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "20px",
      background: "linear-gradient(135deg,#f1efff,#f8f9fc)",
      fontFamily: "Arial,sans-serif",
      boxSizing: "border-box"
    }}>
      <div style={card}>

        <div style={{
          textAlign: "center",
          marginBottom: "25px"
        }}>
          <div style={{
            background: "#5548cf",
            color: "white",
            width: "48px",
            height: "48px",
            borderRadius: "12px",
            display: "grid",
            placeItems: "center",
            margin: "0 auto 12px"
          }}>
            <FileText size={26}/>
          </div>

          <h2 style={{ margin: 0, color: "#292943" }}>
            PDF Studio
          </h2>

          <p style={{ color: "#888", fontSize: "13px" }}>
            Your documents, your workspace.
          </p>
        </div>

        <h2 style={{
          textAlign: "center",
          color: "#292943"
        }}>
          {mode === "signup"
            ? "Create Account"
            : mode === "forgot"
            ? "Reset Password"
            : "Welcome Back"}
        </h2>

        <p style={{
          textAlign: "center",
          color: "#888",
          fontSize: "13px",
          marginBottom: "22px"
        }}>
          {mode === "signup"
            ? "Create your free PDF Studio account."
            : mode === "forgot"
            ? "Enter your email to reset your password."
            : "Sign in to access your PDF workspace."}
        </p>

        {mode !== "forgot" && (
          <>
            <button
              onClick={googleLogin}
              disabled={busy}
              style={{
                ...inputStyle,
                background: "white",
                cursor: "pointer",
                fontWeight: "bold",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "10px"
              }}
            >
              <span style={{ color: "#4285F4", fontSize: "18px" }}>
                G
              </span>
              Continue with Google
            </button>

            <div style={{
              textAlign: "center",
              margin: "20px",
              color: "#999",
              fontSize: "12px"
            }}>
              OR CONTINUE WITH EMAIL
            </div>
          </>
        )}

        <form onSubmit={handleSubmit}>

          <label style={{
            display: "block",
            marginBottom: "7px",
            fontSize: "13px",
            fontWeight: "bold"
          }}>
            Email Address
          </label>

          <div style={{ position: "relative", marginBottom: "18px" }}>
            <Mail size={17} style={{
              position: "absolute",
              left: "12px",
              top: "13px",
              color: "#888"
            }}/>

            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Enter your email"
              style={{ ...inputStyle, paddingLeft: "38px" }}
            />
          </div>

          {mode !== "forgot" && (
            <>
              <label style={{
                display: "block",
                marginBottom: "7px",
                fontSize: "13px",
                fontWeight: "bold"
              }}>
                Password
              </label>

              <div style={{ position: "relative", marginBottom: "12px" }}>
                <Lock size={17} style={{
                  position: "absolute",
                  left: "12px",
                  top: "13px",
                  color: "#888"
                }}/>

                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  style={{ ...inputStyle, paddingLeft: "38px" }}
                />
              </div>
            </>
          )}

          {mode === "signin" && (
            <div style={{ textAlign: "right", marginBottom: "18px" }}>
              <button
                type="button"
                onClick={() => {
                  setMode("forgot");
                  setMessage(null);
                }}
                style={{
                  border: "none",
                  background: "none",
                  color: "#5548cf",
                  cursor: "pointer",
                  fontSize: "12px"
                }}
              >
                Forgot Password?
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            style={{
              ...buttonStyle,
              opacity: busy ? 0.7 : 1
            }}
          >
            {busy
              ? "Please wait..."
              : mode === "signup"
              ? "Create Account"
              : mode === "forgot"
              ? "Send Reset Link"
              : "Sign In"}
          </button>

        </form>

        {message && (
          <div style={{
            marginTop: "15px",
            padding: "12px",
            borderRadius: "8px",
            fontSize: "12px",
            background: message.type === "success"
              ? "#e8f8ef"
              : "#fff0f0",
            color: message.type === "success"
              ? "#16834c"
              : "#c03945"
          }}>
            {message.text}
          </div>
        )}

        <div style={{
          textAlign: "center",
          marginTop: "23px",
          fontSize: "13px",
          color: "#777"
        }}>
          {mode === "signin" ? (
            <>
              Don't have an account?{" "}
              <button
                onClick={() => {
                  setMode("signup");
                  setMessage(null);
                }}
                style={{
                  border: "none",
                  background: "none",
                  color: "#5548cf",
                  fontWeight: "bold",
                  cursor: "pointer"
                }}
              >
                Sign Up
              </button>
            </>
          ) : mode === "signup" ? (
            <>
              Already have an account?{" "}
              <button
                onClick={() => {
                  setMode("signin");
                  setMessage(null);
                }}
                style={{
                  border: "none",
                  background: "none",
                  color: "#5548cf",
                  fontWeight: "bold",
                  cursor: "pointer"
                }}
              >
                Sign In
              </button>
            </>
          ) : (
            <button
              onClick={() => {
                setMode("signin");
                setMessage(null);
              }}
              style={{
                border: "none",
                background: "none",
                color: "#5548cf",
                cursor: "pointer"
              }}
            >
              Back to Sign In
            </button>
          )}
        </div>

        <p style={{
          textAlign: "center",
          fontSize: "10px",
          color: "#aaa",
          marginTop: "22px"
        }}>
          PDF Studio · Secure Authentication
        </p>

      </div>
    </div>
  );
}

// PDF TOOLS
const tools = [
  { id: "edit", label: "Edit existing text", icon: Replace },
  { id: "merge", label: "Merge PDFs", icon: Combine },
  { id: "split", label: "Split PDF", icon: Scissors },
  { id: "rotate", label: "Rotate PDF", icon: RotateCw }
];

// MAIN APPLICATION
function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [tool, setTool] = useState("edit");
  const [files, setFiles] = useState([]);
  const [info, setInfo] = useState(null);
  const [selected, setSelected] = useState(null);
  const [replacement, setReplacement] = useState("");
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [range, setRange] = useState("1-2");
  const [angle, setAngle] = useState("90");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [apiStatus, setApiStatus] = useState("checking");
  const [paymentBusy, setPaymentBusy] = useState(false);

  // CHECK LOGIN SESSION
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) console.error(error.message);

      setSession(data?.session ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
        setAuthLoading(false);
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // CHECK BACKEND
  useEffect(() => {
    healthCheck()
      .then(() => setApiStatus("online"))
      .catch(() => setApiStatus("offline"));
  }, []);

  const file = files[0] || null;

  const pageItems = useMemo(
    () => (info?.items || []).filter(x => x.page === page),
    [info, page]
  );

  const filteredItems = useMemo(
    () => pageItems.filter(x =>
      x.text.toLowerCase().includes(query.toLowerCase())
    ),
    [pageItems, query]
  );

  async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage({ type: "error", text: error.message });
    }
  }

  // RAZORPAY PAYMENT INTEGRATION
  async function startPayment() {
    if (!session?.access_token) {
      setMessage({
        type: "error",
        text: "Please sign in before making a payment."
      });
      return;
    }

    setPaymentBusy(true);
    setMessage(null);

    try {
      // Load Razorpay Checkout only when the user clicks Pay now.
      if (!window.Razorpay) {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = resolve;
          script.onerror = () => reject(
            new Error("Could not load Razorpay Checkout. Check your internet connection.")
          );
          document.body.appendChild(script);
        });
      }

      // Create the order on the backend.
      const orderResponse = await fetch(`${API_BASE}/api/create-order`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      const orderData = await orderResponse.json();

      if (!orderResponse.ok) {
        throw new Error(
          orderData.detail || "Unable to create payment order."
        );
      }

      if (!orderData.key_id || !orderData.order_id) {
        throw new Error(
          "Payment configuration is incomplete. Please contact support."
        );
      }

      const options = {
        key: orderData.key_id,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "PDF Studio",
        description: "PDF Studio access",
        order_id: orderData.order_id,

        prefill: {
          email: session.user.email || ""
        },

        theme: {
          color: "#5548cf"
        },

        // Verify payment on the backend.
        handler: async function (paymentResponse) {
          try {
            const verifyResponse = await fetch(
              `${API_BASE}/api/verify-payment`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${session.access_token}`
                },
                body: JSON.stringify({
                  razorpay_payment_id:
                    paymentResponse.razorpay_payment_id,
                  razorpay_order_id:
                    paymentResponse.razorpay_order_id,
                  razorpay_signature:
                    paymentResponse.razorpay_signature
                })
              }
            );

            const verifyData = await verifyResponse.json();

            if (!verifyResponse.ok || !verifyData.verified) {
              throw new Error(
                verifyData.detail || "Payment verification failed."
              );
            }

            setMessage({
              type: "success",
              text: "Payment verified successfully. Thank you for your purchase!"
            });

          } catch (error) {
            setMessage({
              type: "error",
              text: error.message ||
                "Payment verification failed. Please contact support."
            });
          } finally {
            setPaymentBusy(false);
          }
        },

        modal: {
          ondismiss: () => {
            setPaymentBusy(false);
            setMessage({
              type: "error",
              text: "Payment window closed. No payment confirmation was received."
            });
          }
        }
      };

      const checkout = new window.Razorpay(options);

      checkout.on("payment.failed", function (response) {
        setPaymentBusy(false);
        setMessage({
          type: "error",
          text: response.error?.description ||
            "Payment failed. Please try again."
        });
      });

      checkout.open();

    } catch (error) {
      setPaymentBusy(false);
      setMessage({
        type: "error",
        text: error.message ||
          "Unable to start payment. Please try again."
      });
    }
  }

  function changeTool(id) {
    setTool(id);
    setFiles([]);
    setInfo(null);
    setSelected(null);
    setMessage(null);
  }

  async function chooseFiles(list) {
    const picked = Array.from(list || []);

    setFiles(tool === "merge" ? picked : picked.slice(0, 1));
    setInfo(null);
    setSelected(null);
    setMessage(null);

    if (tool === "edit" && picked[0]) {
      setBusy(true);

      try {
        const result = await inspectPdf(picked[0]);

        setInfo(result);
        setPage(1);

        setMessage({
          type: "success",
          text: `Found ${result.items.length} selectable text blocks across ${result.page_count} pages.`
        });

      } catch (e) {
        setMessage({ type: "error", text: e.message });
      } finally {
        setBusy(false);
      }
    }
  }

  function selectItem(item) {
    setSelected(item);
    setReplacement(item.text);
    setPage(item.page);
  }

  async function run() {
    setMessage(null);

    if (!files.length) {
      return setMessage({
        type: "error",
        text: "Choose a PDF file first."
      });
    }

    setBusy(true);

    try {
      if (tool === "edit") {
        if (!selected) {
          throw new Error("Select a text block first.");
        }

        if (!replacement.trim()) {
          throw new Error("Replacement text cannot be empty.");
        }

        const response = await replacePdfText(
          file,
          selected.page,
          selected.bbox,
          replacement
        );

        saveBlob(await response.blob(), "pdf-studio-edited.pdf");

        setMessage({
          type: "success",
          text: "Text replacement completed successfully."
        });

      } else if (tool === "merge") {
        if (files.length < 2) {
          throw new Error("Choose at least two PDFs.");
        }

        const response = await transformPdf("/api/merge", files);

        saveBlob(await response.blob(), "merged.pdf");

        setMessage({
          type: "success",
          text: "PDFs merged successfully."
        });

      } else if (tool === "split") {
        const response = await transformPdf(
          "/api/split",
          [file],
          { page_range: range }
        );

        saveBlob(await response.blob(), "split-pages.pdf");

        setMessage({
          type: "success",
          text: "Pages exported successfully."
        });

      } else {
        const response = await transformPdf(
          "/api/rotate",
          [file],
          { angle }
        );

        saveBlob(await response.blob(), "rotated.pdf");

        setMessage({
          type: "success",
          text: "PDF rotated successfully."
        });
      }

    } catch (e) {
      setMessage({ type: "error", text: e.message });
    } finally {
      setBusy(false);
    }
  }

  // AUTH LOADING
  if (authLoading) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center"
      }}>
        <LoaderCircle className="spin"/>
        Checking your account...
      </div>
    );
  }

  // SHOW LOGIN IF NOT AUTHENTICATED
  if (!session) {
    return <Auth />;
  }

  // PDF WORKSPACE
  return (
    <div className="app">

      <header className="topbar">

        <a className="brand" href="#">
          <span className="brand-icon">
            <FileText/>
          </span>
          PDF<span>Studio</span>
        </a>

        <nav>
          <a href="#tools">Tools</a>
          <a href="#editor">Workspace</a>
          <a href="#privacy">Privacy</a>
        </nav>

        <span className={`api-pill ${apiStatus}`}>
          <i/> API {apiStatus}
        </span>

        <span style={{
          display: "flex",
          alignItems: "center",
          gap: "5px",
          fontSize: "11px"
        }}>
          <UserCircle size={16}/>
          {session.user.email}
        </span>

        {/* RAZORPAY PAYMENT BUTTON */}
        <button
          onClick={startPayment}
          disabled={paymentBusy}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "5px",
            padding: "8px 12px",
            border: "none",
            borderRadius: "7px",
            background: "#5548cf",
            color: "white",
            cursor: paymentBusy ? "wait" : "pointer",
            opacity: paymentBusy ? 0.7 : 1
          }}
        >
          {paymentBusy ? "Please wait..." : "Pay now"}
        </button>

        <button
          onClick={signOut}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "5px",
            padding: "8px 12px",
            border: "1px solid #ddd",
            borderRadius: "7px",
            background: "white",
            cursor: "pointer"
          }}
        >
          <LogOut size={15}/> Sign Out
        </button>

      </header>

      <main>

        <section className="hero">
          <div className="eyebrow">
            <Sparkles size={14}/> YOUR PDF WORKSPACE
          </div>

          <h1>
            Edit your PDFs.<br/>
            <em>Keep moving.</em>
          </h1>

          <p>
            Replace existing text, merge documents, extract pages
            and rotate PDFs in one simple workspace.
          </p>

          <a className="cta" href="#editor">
            Open PDF editor <ChevronRight size={17}/>
          </a>

          <div className="hero-foot">
            <ShieldCheck size={15}/>
            Files are processed by your connected PDF Studio API.
          </div>
        </section>

        <section id="tools" className="tools">

          <div className="section-title">
            <div>
              <div className="eyebrow">PDF TOOLKIT</div>
              <h2>What would you like to do?</h2>
            </div>
          </div>

          <div className="tool-grid">
            {tools.map(t => (
              <button
                key={t.id}
                className={`tool-card ${tool === t.id ? "active" : ""}`}
                onClick={() => changeTool(t.id)}
              >
                <t.icon/>
                <strong>{t.label}</strong>
                <small>
                  {t.id === "edit"
                    ? "Find and replace existing page text"
                    : t.id === "merge"
                    ? "Combine documents in order"
                    : t.id === "split"
                    ? "Export selected page ranges"
                    : "Rotate every page"}
                </small>
              </button>
            ))}
          </div>
        </section>

        <section id="editor" className="workspace">

          <div className="workspace-head">
            <div className="eyebrow">WORKSPACE</div>
            <h2>{tools.find(t => t.id === tool)?.label}</h2>
            <p>Upload a PDF and choose an operation.</p>
          </div>

          <div className="work-card">

            <aside className="sidebar">
              <div className="side-label">TOOLS</div>

              {tools.map(t => (
                <button
                  key={t.id}
                  onClick={() => changeTool(t.id)}
                  className={tool === t.id ? "chosen" : ""}
                >
                  <t.icon size={17}/>
                  {t.label}
                </button>
              ))}

              <div className="privacy">
                <ShieldCheck size={18}/>
                <b>Document privacy</b>
                <small>
                  Temporary in-memory processing. Files are not saved
                  to a permanent server folder.
                </small>
              </div>
            </aside>

            <div className="work-main">

              <label className="upload">
                <Upload size={23}/>
                <b>
                  {files.length
                    ? `${files.length} file(s) selected`
                    : "Choose PDF file(s)"}
                </b>

                <small>
                  PDF only · {tool === "merge"
                    ? "Select two or more files"
                    : "One file at a time"}
                </small>

                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  multiple={tool === "merge"}
                  onChange={e => chooseFiles(e.target.files)}
                />
              </label>

              {files.length > 0 && (
                <div className="file-chips">
                  {files.map((f, i) => (
                    <span key={`${f.name}-${i}`}>
                      <FileText size={14}/>
                      {f.name}
                      <button
                        onClick={() => setFiles(curr =>
                          curr.filter((_, j) => j !== i)
                        )}
                        aria-label="Remove file"
                      >
                        <Trash2 size={13}/>
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {tool === "edit" && file && info && (
                <div className="editor-grid">

                  <div className="preview-panel">
                    <div className="panel-head">
                      <b>Page preview</b>

                      <div className="page-nav">
                        <button
                          disabled={page <= 1}
                          onClick={() => setPage(p => p - 1)}
                        >
                          <ChevronLeft size={16}/>
                        </button>

                        <span>{page} / {info.page_count}</span>

                        <button
                          disabled={page >= info.page_count}
                          onClick={() => setPage(p => p + 1)}
                        >
                          <ChevronRight size={16}/>
                        </button>
                      </div>
                    </div>

                    <PdfCanvas
                      file={file}
                      pageNumber={page}
                      selectedBox={selected?.bbox}
                    />
                  </div>

                  <div className="text-panel">
                    <div className="panel-head">
                      <b>Text found on page</b>
                      <span>{pageItems.length} blocks</span>
                    </div>

                    <div className="search">
                      <Search size={15}/>
                      <input
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        placeholder="Search page text"
                      />
                    </div>

                    <div className="text-list">
                      {filteredItems.map(item => (
                        <button
                          key={item.id}
                          onClick={() => selectItem(item)}
                          className={
                            selected?.id === item.id ? "selected" : ""
                          }
                        >
                          <span>{item.text}</span>
                          <small>
                            {item.font_size.toFixed(1)} pt · {item.font}
                          </small>
                        </button>
                      ))}

                      {filteredItems.length === 0 && (
                        <p className="empty">
                          No text blocks found on this page.
                        </p>
                      )}
                    </div>

                    <label className="replace-label">
                      Replacement text
                      <textarea
                        value={replacement}
                        onChange={e => setReplacement(e.target.value)}
                        rows={3}
                        placeholder="Select a text block above, then enter replacement text."
                      />
                    </label>

                    <p className="hint">
                      The selected text area is permanently redacted
                      in the output, then replacement text is inserted.
                      Always review the result.
                    </p>
                  </div>
                </div>
              )}

              {tool === "split" && (
                <label className="field">
                  Pages to extract
                  <input
                    value={range}
                    onChange={e => setRange(e.target.value)}
                    placeholder="e.g. 1-3,5"
                  />
                </label>
              )}

              {tool === "rotate" && (
                <label className="field">
                  Rotation
                  <select
                    value={angle}
                    onChange={e => setAngle(e.target.value)}
                  >
                    <option value="90">90° clockwise</option>
                    <option value="180">180°</option>
                    <option value="270">270° clockwise</option>
                  </select>
                </label>
              )}

              {tool === "merge" && (
                <p className="hint">
                  Files will be merged in the order selected.
                  Choose at least two PDFs.
                </p>
              )}

              {message && (
                <div className={`message ${message.type}`}>
                  <span>
                    {message.type === "success"
                      ? <CheckCircle2 size={17}/>
                      : <AlertCircle size={17}/>}
                  </span>
                  {message.text}
                </div>
              )}

              <button
                className="run"
                disabled={
                  busy ||
                  !files.length ||
                  (tool === "edit" && !selected)
                }
                onClick={run}
              >
                {busy
                  ? <><LoaderCircle className="spin"/> Processing…</>
                  : <><Download size={17}/>
                    {tool === "edit"
                      ? "Replace text & download"
                      : "Process & download PDF"}
                    </>}
              </button>

              <small className="disclaimer">
                Text replacement works on selectable text in text-based
                PDFs. Scanned documents need OCR. Font matching and
                line layout may vary.
              </small>

            </div>
          </div>
        </section>

        <section className="privacy-banner" id="privacy">
          <ShieldCheck/>
          <div>
            <b>Privacy-conscious processing</b>
            <p>
              Uploads are handled in memory and are not written
              to persistent storage. Use documents you have
              permission to edit.
            </p>
          </div>
        </section>

      </main>

      <footer>
        <b>PDF Studio</b>
        <span>Independent PDF toolkit · Open-source components</span>
        <span>© {new Date().getFullYear()}</span>
      </footer>

    </div>
  );
}

export default App;
