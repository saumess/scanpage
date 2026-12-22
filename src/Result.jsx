import { message } from "./pass";
import { Icon } from "./Icon";
export default function Result({ result, counter, next, retry }) {
  const [kind, title, detail] = message(result, counter);
  return (
    <div className={"result " + kind} role="alert">
      <div className="symbol">
        <Icon kind={kind} />
      </div>
      <h2>{title}</h2>
      <p>{detail}</p>
      {result === "connection" && retry && (
        <button onClick={retry}>Retry same scan</button>
      )}
      {kind !== "wait" && (
        <button
          className={result === "connection" ? "secondary" : ""}
          onClick={next}
        >
          {result === "connection"
            ? "Leave for supervisor review"
            : "Next pass →"}
        </button>
      )}
    </div>
  );
}
