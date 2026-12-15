"use client";

export function PechatButon() {
  return (
    <button type="button" className="dg-print" onClick={() => window.print()}>
      🖨 Печат / Запази като PDF
    </button>
  );
}
