
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  ArrowDownLeft,
  X,
  Eye,
} from "lucide-react";
import {
  getTransactionHistory,
  getTransaction,
} from "../api/transactionApi";

function TransactionTable({ accountNumber }) {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  useEffect(() => {
    if (!accountNumber) {
      setTransactions([]);
      setLoading(false);
      return;
    }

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

  const handleViewDetails = async (transactionId) => {
    try {
      setSelectedTransaction(null);
      setDetailError("");
      setDetailLoading(true);

      const response = await getTransaction(transactionId);
      setSelectedTransaction(response.data);
    } catch (err) {
      setDetailError(
        err.response?.data?.message ||
          "Unable to load transaction details."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const formatDate = (date) => {
    return date
      ? new Date(date).toLocaleString("en-IN")
      : "Not available";
  };

  const formatAmount = (amount) => {
    return Number(amount).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const DetailRow = ({ label, value }) => (
    <div className="flex flex-col gap-1 border-b border-slate-100 py-3 sm:flex-row sm:justify-between">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="break-all text-sm font-semibold text-[#172B4D] sm:max-w-[60%] sm:text-right">
        {value ?? "Not available"}
      </span>
    </div>
  );

  // Filter transactions
  const filteredTransactions = transactions.filter((transaction) => {
    const search = searchTerm.trim().toLowerCase();

    const matchesSearch =
      !search ||
      transaction.referenceNumber?.toLowerCase().includes(search) ||
      transaction.id?.toLowerCase().includes(search);

    const matchesType =
      typeFilter === "ALL" ||
      transaction.type?.toUpperCase() === typeFilter;

    const status = transaction.status?.toUpperCase();

    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "COMPLETED" && status === "COMPLETED") ||
      (statusFilter === "PENDING" &&
        [
          "PROCESSING",
          "PENDING_VERIFICATION",
          "CREDIT_PENDING",
        ].includes(status)) ||
      (statusFilter === "FAILED" &&
        ["FAILED", "FLAGGED", "REFUNDED"].includes(status));

    const transactionDate = transaction.createdAt
      ? new Date(transaction.createdAt)
      : null;

    const matchesFromDate =
      !fromDate ||
      (transactionDate &&
        transactionDate >= new Date(`${fromDate}T00:00:00`));

    const matchesToDate =
      !toDate ||
      (transactionDate &&
        transactionDate <= new Date(`${toDate}T23:59:59.999`));

    return (
      matchesSearch &&
      matchesType &&
      matchesStatus &&
      matchesFromDate &&
      matchesToDate
    );
  });

  const clearFilters = () => {
    setSearchTerm("");
    setTypeFilter("ALL");
    setStatusFilter("ALL");
    setFromDate("");
    setToDate("");
  };

  return (
    <>
      <div className="w-full min-w-0 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">

        {/* Header and Filters */}
        <div className="border-b border-slate-100 px-4 py-4 sm:px-6 sm:py-5">
          <div>
            <h3 className="text-base font-bold text-[#172B4D] sm:text-lg">
              Recent Transactions
            </h3>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Your latest financial activities
            </p>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <input
              type="text"
              placeholder="Search transaction ID or reference..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="min-w-0 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
            />

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
            >
              <option value="ALL">All Types</option>
              <option value="TRANSFER">Transfer</option>
              <option value="DEPOSIT">Deposit</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="COMPLETED">Completed</option>
              <option value="PENDING">Pending</option>
              <option value="FAILED">Failed</option>
            </select>

            <div>
  <label className="mb-1 block text-xs font-semibold text-slate-600">
    From Date
  </label>
  <input
    type="date"
    value={fromDate}
    onChange={(e) => setFromDate(e.target.value)}
    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
  />
</div>

<div>
  <label className="mb-1 block text-xs font-semibold text-slate-600">
    To Date
  </label>
  <input
    type="date"
    value={toDate}
    onChange={(e) => setToDate(e.target.value)}
    min={fromDate || undefined}
    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
  />
</div>

            <button
              onClick={clearFilters}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Clear Filters
            </button>
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Showing {filteredTransactions.length} of {transactions.length} transactions
          </p>
        </div>

        {/* Loading */}
        {loading && (
          <p className="p-6 text-center text-sm text-slate-500">
            Loading transactions...
          </p>
        )}

        {/* Error */}
        {error && (
          <p className="m-4 rounded-lg bg-red-50 p-4 text-sm text-red-600">
            {error}
          </p>
        )}

        {/* No transactions */}
        {!loading && !error && transactions.length === 0 && (
          <p className="p-6 text-center text-sm text-slate-500">
            No transactions found.
          </p>
        )}

        {/* No matching filters */}
        {!loading &&
          !error &&
          transactions.length > 0 &&
          filteredTransactions.length === 0 && (
            <p className="p-6 text-center text-sm text-slate-500">
              No transactions match your filters.
            </p>
          )}

        {/* Transaction Table */}
        {!loading && !error && filteredTransactions.length > 0 && (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[700px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-4 font-semibold sm:px-6">
                    Transaction
                  </th>
                  <th className="px-4 py-4 font-semibold sm:px-6">
                    Date
                  </th>
                  <th className="px-4 py-4 font-semibold sm:px-6">
                    Amount
                  </th>
                  <th className="px-4 py-4 font-semibold sm:px-6">
                    Status
                  </th>
                  <th className="px-4 py-4 font-semibold sm:px-6">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.map((transaction) => {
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
                        {formatDate(transaction.createdAt)}
                      </td>

                      <td
                        className={`whitespace-nowrap px-4 py-4 text-sm font-semibold sm:px-6 ${
                          isCredit
                            ? "text-emerald-600"
                            : "text-[#172B4D]"
                        }`}
                      >
                        {isCredit ? "+" : "-"}₹
                        {formatAmount(transaction.amount)}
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

                      <td className="px-4 py-4 sm:px-6">
                        <button
                          onClick={() =>
                            handleViewDetails(transaction.id)
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                        >
                          <Eye size={14} />
                          View
                        </button>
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

      {/* Transaction Details Modal */}
      {(detailLoading || detailError || selectedTransaction) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
              <h2 className="text-lg font-bold text-[#172B4D]">
                Transaction Details
              </h2>

              <button
                onClick={() => {
                  setSelectedTransaction(null);
                  setDetailError("");
                }}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close transaction details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5">
              {detailLoading && (
                <p className="py-8 text-center text-sm text-slate-500">
                  Loading transaction details...
                </p>
              )}

              {detailError && (
                <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
                  {detailError}
                </p>
              )}

              {selectedTransaction && (
                <>
                  <div className="mb-5 text-center">
                    <p className="text-sm text-slate-500">
                      Transaction Amount
                    </p>
                    <p className="mt-2 text-3xl font-bold text-[#172B4D]">
                      ₹{formatAmount(selectedTransaction.amount)}
                    </p>
                    <span className="mt-3 inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      {selectedTransaction.status}
                    </span>
                  </div>

                  <DetailRow
                    label="Transaction ID"
                    value={selectedTransaction.id}
                  />
                  <DetailRow
                    label="Reference Number"
                    value={selectedTransaction.referenceNumber}
                  />
                  <DetailRow
                    label="Transaction Type"
                    value={selectedTransaction.type}
                  />
                  <DetailRow
                    label="Sender Account"
                    value={selectedTransaction.senderAccountNumber}
                  />
                  <DetailRow
                    label="Receiver Account"
                    value={selectedTransaction.receiverAccountNumber}
                  />
                  <DetailRow
                    label="Description"
                    value={selectedTransaction.description}
                  />
                  <DetailRow
                    label="Failure Reason"
                    value={selectedTransaction.failureReason}
                  />
                  <DetailRow
                    label="Created At"
                    value={formatDate(selectedTransaction.createdAt)}
                  />
                  <DetailRow
                    label="Completed At"
                    value={formatDate(selectedTransaction.completedAt)}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default TransactionTable;
