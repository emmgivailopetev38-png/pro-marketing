/** 404 на страниците на партньора: без линкове към сайта (изолация от екипа). */
export default function NotFound() {
  return (
    <div style={{ display: "grid", minHeight: "100vh", placeItems: "center", padding: 24, textAlign: "center", background: "#04060d", color: "#eaf4ff" }}>
      <div>
        <h1 style={{ fontSize: 28, fontWeight: 800, margin: 0 }}>Тази страница я няма</h1>
        <p style={{ marginTop: 10, color: "#90a6c4" }}>Проверете линка, който сте получили.</p>
      </div>
    </div>
  );
}
