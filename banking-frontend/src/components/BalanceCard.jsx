
import { TrendingUp, TrendingDown, Wallet } from "lucide-react";

function BalanceCard({ title, amount, change, type }) {
  const isBalance = type === "balance";
  const isIncome = type === "income";

  const Icon = isBalance
    ? Wallet
    : isIncome
      ? TrendingUp
      : TrendingDown;

  const iconStyle = isBalance
    ? "bg-blue-100 text-blue-600"
    : isIncome
      ? "bg-emerald-100 text-emerald-600"
      : "bg-rose-100 text-rose-600";

  return (
    <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm transition hover:shadow-md sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`shrink-0 rounded-xl p-2.5 sm:p-3 ${iconStyle}`}>
          <Icon size={22} />
        </div>
      </div>

      <h3 className="mt-4 break-words text-xl font-bold text-[#172B4D] sm:mt-5 sm:text-2xl">
        ₹{Number(amount).toLocaleString("en-IN")}
      </h3>

      <p className="mt-3 text-xs text-slate-500">
        <span className={
          isIncome
            ? "font-semibold text-emerald-600"
            : isBalance
              ? "font-semibold text-blue-600"
              : "font-semibold text-rose-600"
        }>
          {change}
        </span>{" "}
        compared to last month
      </p>
    </div>
  );
}

export default BalanceCard;
