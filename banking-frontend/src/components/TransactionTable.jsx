
import { useEffect, useState } from "react";
import { ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { getTransactionHistory } from "../api/transactionApi";

function TransactionTable({ accountNumber }) {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!accountNumber) return;

    const fetchTransactions = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getTransactionHistory(accountNumber);
        setTransactions(response.data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load transaction history."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
  }, [accountNumber]);

  return (
    <div className="w-full min-w-0 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6 sm:py-5">
        <div>
          <h3 className="text-base font-bold text-[#172B4D] sm:text-lg">
            Recent Transactions
          </h3>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Your latest financial activities
          </p>
        </div>
      </div>

      {loading && (
        <p className="p-6 text-center text-sm text-slate-500">
          Loading transactions...
        </p>
      )}

      {error && (
        <p className="m-4 rounded-lg bg-red-50 p-4 text-sm text-red-600">
          {error}
        </p>
      )}

      {!loading && !error && transactions.length === 0 && (
        <p className="p-6 text-center text-sm text-slate-500">
          No transactions found.
        </p>
      )}

      {!loading && !error && transactions.length > 0 && (
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[600px] text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-4 font-semibold sm:px-6">Transaction</th>
                <th className="px-4 py-4 font-semibold sm:px-6">Date</th>
                <th className="px-4 py-4 font-semibold sm:px-6">Amount</th>
                <th className="px-4 py-4 font-semibold sm:px-6">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {transactions.map((transaction) => {
                const isCredit =
                  transaction.senderAccountNumber !== accountNumber;

                const isCompleted =
                  transaction.status?.toUpperCase() === "COMPLETED";

                return (
                  <tr
                    key={transaction.id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-4 py-4 sm:px-6">
                      <div className="flex items-center gap-3">
                        <div
                          className={`shrink-0 rounded-xl p-2 ${
                            isCredit
                              ? "bg-emerald-50 text-emerald-600"
                              : "bg-rose-50 text-rose-600"
                          }`}
                        >
                          {isCredit ? (
                            <ArrowDownLeft size={19} />
                          ) : (
                            <ArrowUpRight size={19} />
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#172B4D]">
                            {transaction.description || transaction.type}
                          </p>
                          <p className="text-xs text-slate-500">
                            {isCredit ? "Money received" : "Money sent"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-500 sm:px-6">
                      {transaction.createdAt
                        ? new Date(transaction.createdAt).toLocaleString("en-IN")
                        : "—"}
                    </td>

                    <td
                      className={`whitespace-nowrap px-4 py-4 text-sm font-semibold sm:px-6 ${
                        isCredit ? "text-emerald-600" : "text-[#172B4D]"
                      }`}
                    >
                      {isCredit ? "+" : "-"}₹
                      {Number(transaction.amount).toLocaleString("en-IN")}
                    </td>

                    <td className="px-4 py-4 sm:px-6">
                      <span
                        className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                          isCompleted
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {transaction.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="border-t border-slate-100 px-4 py-2 text-center text-xs text-slate-400 sm:hidden">
        Swipe left or right to view all columns
      </div>
    </div>
  );
}

export default TransactionTable;
