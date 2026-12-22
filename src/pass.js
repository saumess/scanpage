export async function prepare(text, counter) {
  if (
    !["Veg", "Non-veg"].includes(counter) ||
    typeof text !== "string" ||
    !/^SAU1\.[0-9a-f]{64}$/.test(text)
  )
    return null;
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return {
    p_counter: counter,
    p_hash: Array.from(new Uint8Array(digest), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join(""),
    p_attempt: crypto.randomUUID(),
  };
}
export function message(result, counter) {
  const other = counter === "Veg" ? "Non-veg" : "Veg";
  switch (result) {
    case "accepted":
      return ["ok", "Serve " + counter, "One meal · Pass checked in"];
    case "used":
      return [
        "bad",
        "Already used",
        "Do not serve. This pass was checked in earlier.",
      ];
    case "wrong_counter":
      return [
        "warn",
        "Go to " + other,
        "Wrong counter. The pass is still valid.",
      ];
    case "invalid":
      return [
        "bad",
        "Invalid pass",
        "Do not serve. Ask for the original dinner QR.",
      ];
    case "closed":
      return [
        "warn",
        "Scanning closed",
        "Do not serve. Contact the mess administrator.",
      ];
    case "recorded":
      return [
        "warn",
        "Scan already recorded",
        "Check with the counter lead before serving. Do not issue a second meal.",
      ];
    case "denied":
      return [
        "bad",
        "Access denied",
        "Do not serve. Sign in with an active operator account.",
      ];
    case "checking":
      return [
        "wait",
        "Checking pass…",
        "Wait for confirmation before serving.",
      ];
    default:
      return [
        "warn",
        "Could not confirm",
        "Do not serve. Reconnect and retry the same scan.",
      ];
  }
}
