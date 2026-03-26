export default function QuestionCard({ question = "Waiting for question...", questionNum }) {
  return (
    <section className="card question-card">
      <p className="eyebrow">Question {questionNum ? `#${questionNum}` : ""}</p>
      <div className="question-text">{question}</div>
    </section>
  );
}
