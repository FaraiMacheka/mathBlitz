export default function AnswerInput({ answer, onAnswerChange, onSubmit, onSkip, disabled }) {
  return (
    <form className="card answer-form" onSubmit={onSubmit}>
      <label className="eyebrow" htmlFor="answer">
        Your Answer
      </label>
      <input
        id="answer"
        name="answer"
        type="number"
        inputMode="numeric"
        placeholder="Type your answer"
        value={answer}
        onChange={(event) => onAnswerChange(event.target.value)}
        disabled={disabled}
      />
      <div className="answer-actions">
        <button className="button" type="submit" disabled={disabled}>
          Submit
        </button>
        <button className="button button-secondary" type="button" onClick={onSkip} disabled={disabled}>
          Skip
        </button>
      </div>
    </form>
  );
}
