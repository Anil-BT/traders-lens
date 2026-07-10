import { TradeForm } from "@/components/trades/TradeForm";

export default function NewTradePage() {
  return (
    <div className="space-y-8 fade-in">
      <header>
        <h1 className="page-title">Log trade</h1>
        <p className="page-subtitle">
          Capture execution, risk, and psychology in one pass.
        </p>
      </header>
      <TradeForm mode="create" />
    </div>
  );
}
