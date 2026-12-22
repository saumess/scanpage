import { useEffect, useState, useRef } from "react";
import Scanner from "./Scanner";
import Result from "./Result";
import { check } from "./supabase";
import { prepare } from "./pass";
import { beep, buzz, unlock } from "./feedback";

export default function Scan() {
  const [counter, choose] = useState(""),
    [status, set] = useState(null),
    [error, fail] = useState(""),
    [result, show] = useState(""),
    [visible, focus] = useState(!document.hidden);
  const pending = useRef(),
    busy = useRef(false),
    seq = useRef(0);
  async function refresh() {
    if (busy.current || document.hidden) return;
    const ticket = ++seq.current;
    try {
      const data = await check();
      if (ticket === seq.current) {
        set(data);
        fail("");
      }
    } catch (e) {
      if (ticket === seq.current)
        fail(e.message === "denied" ? "denied" : "connection");
    }
  }
  useEffect(() => {
    function change() {
      focus(!document.hidden);
      if (document.hidden)
        show((old) => (old === "accepted" ? "recorded" : old));
      refresh();
    }
    refresh();
    const timer = setInterval(refresh, 10000);
    document.addEventListener("visibilitychange", change);
    return () => {
      ++seq.current;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", change);
    };
  }, []);
  async function scan(text) {
    if (busy.current) return;
    busy.current = true;
    const generation = ++seq.current;
    show("checking");
    let outcome;
    try {
      if (text !== undefined) pending.current = await prepare(text, counter);
      if (!pending.current) outcome = "invalid";
      else {
        const data = await check(pending.current);
        if (generation !== seq.current) return;
        set(data);
        fail("");
        outcome = data.result;
      }
    } catch (e) {
      outcome = e.message === "denied" ? "denied" : "connection";
    } finally {
      busy.current = false;
    }
    if (generation !== seq.current) return;
    if (outcome === "denied") fail("denied");
    if (document.hidden && outcome === "accepted") outcome = "recorded";
    show(outcome || "connection");
    beep(outcome === "accepted");
    buzz(outcome === "accepted");
  }
  function next() {
    pending.current = null;
    show("");
    refresh();
  }
  const available = status?.open && !error;
  return (
    <>
      <div className="heading">
        <h1>Pass scanner</h1>
        <span className={"pill " + (available ? "live" : "")}>
          {error
            ? "Paused"
            : !status
              ? "Connecting"
              : available
                ? "Live"
                : "Closed"}
        </span>
      </div>
      <section className="totals">
        <div>
          <small>Served</small>
          <b>{status ? status.veg + status.nonveg : "—"}</b>
        </div>
        <div>
          <small>Veg</small>
          <b>{status?.veg ?? "—"}</b>
        </div>
        <div>
          <small>Non-veg</small>
          <b>{status?.nonveg ?? "—"}</b>
        </div>
      </section>
      {counter && (
        <div className="counter">
          <strong>
            <i className={counter === "Veg" ? "veg" : "meat"} />
            {counter} counter
          </strong>
          <button
            className="quiet"
            disabled={!!result}
            onClick={() => choose("")}
          >
            Switch
          </button>
        </div>
      )}
      {counter && (available || result) ? (
        <>
          <section className="stage">
            {visible && available && (
              <Scanner paused={!!result} onRead={scan} />
            )}
            {result && (
              <Result
                result={result}
                counter={counter}
                next={next}
                retry={pending.current ? () => scan() : null}
              />
            )}
          </section>
          <p className="hint">
            {result
              ? "Remove the pass before continuing."
              : "Centre the QR in the frame. Serve only on green."}
          </p>
        </>
      ) : error || !status || !status.open ? (
        <section className="notice" role="status">
          <h2>
            {error === "denied"
              ? "Access denied"
              : error
                ? "Connection lost"
                : !status
                  ? "Connecting…"
                  : "Scanning is closed"}
          </h2>
          <p>
            {error === "denied"
              ? "Sign in with an active scanner or admin account."
              : error
                ? "Serving is paused. Check your connection."
                : !status
                  ? "Checking your account."
                  : "An admin can open scanning from Event controls."}
          </p>
          <button onClick={refresh}>Refresh</button>
        </section>
      ) : (
        <>
          <h2>Choose your counter</h2>
          <p>Choose the meal being served here.</p>
          {["Veg", "Non-veg"].map((m) => (
            <button
              className="meal"
              key={m}
              onClick={() => {
                unlock();
                choose(m);
              }}
            >
              <i className={m === "Veg" ? "veg" : "meat"} />
              {m}
              <span>→</span>
            </button>
          ))}
        </>
      )}
    </>
  );
}
