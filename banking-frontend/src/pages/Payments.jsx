
import { useEffect, useState } from "react";
import { getPaymentHistory } from "../api/paymentApi";

function Payments({ accountNumber }) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchPayments = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getPaymentHistory(accountNumber);
        setPayments(response.data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load payment history."
        );
      } finally {
        setLoading(false);
      }
    };

    if (accountNumber) {
      fetchPayments();
    }
  }, [accountNumber]);

  const formatDate = (date) =>
    new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });

  const statusStyle = (status) => {
    switch (status) {
      case "COMPLETED":
        return "bg-green-100 text-green-700";
      case "FAILED":
        return "bg-red-100 text-red-700";
      case "CREATED":
        return "bg-yellow-100 text-yellow-700";
      default:
        return "bg-slate-100 text-slate-600";
    }
  };

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-[#172B4D]">
          Payment History
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          View your payments and Razorpay transactions.
        </p>
      </div>

      {loading && (
        <p className="py-8 text-center text-sm text-slate-500">
          Loading payments...
        </p>
      )}

      {error && (
        <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
          {error}
        </p>
      )}

      {!loading && !error && payments.length === 0 && (
        <p className="py-8 text-center text-sm text-slate-500">
          No payment records found.
        </p>
      )}

      {!loading && !error && payments.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px] text-left text-sm">
            <thead>
              <tr className="border-b text-xs uppercase text-slate-500">
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Account Credited</th>
              </tr>
            </thead>

            <tbody>
              {payments.map((payment) => (
                <tr
                  key={payment.paymentId}
                  className="border-b last:border-0 hover:bg-slate-50"
                >
                  <td className="px-4 py-4">
                    <p className="font-semibold text-[#172B4D]">
                      {payment.description || "Money Added"}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {payment.paymentId}
                    </p>
                  </td>

                  <td className="px-4 py-4 text-slate-600">
                    {formatDate(payment.createdAt)}
                  </td>

                  <td className="px-4 py-4 font-semibold text-[#172B4D]">
                    {payment.currency}{" "}
                    {Number(payment.amount).toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                    })}
                  </td>

                  <td className="px-4 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(payment.status)}`}
                    >
                      {payment.status}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    {payment.accountCredited ? (
                      <span className="font-medium text-green-600">
                        Yes
                      </span>
                    ) : (
                      <span className="font-medium text-slate-500">
                        No
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default Payments;
