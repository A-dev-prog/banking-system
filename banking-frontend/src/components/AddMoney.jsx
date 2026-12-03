
import { useState } from "react";
import {
  createPaymentOrder,
  getPaymentStatus,
} from "../api/paymentApi";

function AddMoney({ accountNumber, onClose, onPaymentSuccess }) {
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const waitForAccountCredit = async (paymentId) => {
  const maxAttempts = 30;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const response = await getPaymentStatus(paymentId);
    const payment = response.data;

    if (payment.status === "FAILED") {
      throw new Error(
        payment.failureReason || "Payment failed."
      );
    }

    if (payment.status === "COMPLETED" && payment.accountCredited) {
      return true;
    }

    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  throw new Error(
    "Payment is taking longer than expected. Please check your payment status."
  );
};

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Please enter a valid amount.");
      return;
    }

    if (!window.Razorpay) {
      setError("Razorpay Checkout SDK could not be loaded. Please refresh the page.");
      return;
    }

    try {
      setLoading(true);

      // Create an order through our backend
      const response = await createPaymentOrder({
        accountNumber,
        amount: numericAmount,
        description: description.trim(),
      });

      const order = response.data;
      const paymentId = order.paymentId;
console.log("Internal Payment ID:", paymentId);

      const options = {
        key: order.razorpayKeyId,
        amount: Math.round(Number(order.amount) * 100),
        currency: order.currency,
        name: "Digital Banking System",
        description: description.trim() || "Add Money",
        order_id: order.razorpayOrderId,

       handler: async function (paymentResponse) {
  console.log("Razorpay Checkout response:", paymentResponse);

  setError("");
  setMessage(
    "Payment received. Waiting for server confirmation and account credit..."
  );

  try {
    await waitForAccountCredit(paymentId);

    setMessage(
      "Payment successful! Your account has been credited."
    );

    onPaymentSuccess?.();
  } catch (err) {
    setError(err.message);
  }
},
modal: {
  ondismiss: async function () {
    setMessage("Checking payment status...");
    setError("");

    try {
      await waitForAccountCredit(paymentId);

      setMessage(
        "Payment successful! Your account has been credited."
      );

      onPaymentSuccess?.();
    } catch (err) {
      if (err.message ===
          "Payment is taking longer than expected. Please check your payment status.") {
        setMessage(
          "Payment window closed. Payment status is still pending. Please check again shortly."
        );
      } else {
        setMessage("");
        setError(err.message);
      }
    }
  },
},

        theme: {
          color: "#4169E1",
        },
      };

      const razorpay = new window.Razorpay(options);

     razorpay.on("payment.failed", function (paymentResponse) {
  console.error("Razorpay payment failed:", paymentResponse);

  setMessage("");

  setError(
    paymentResponse.error?.description ||
      "Payment failed. Please try again."
  );
});

      razorpay.open();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to create payment order. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-lg font-bold text-[#172B4D]">
          Add Money
        </h2>

        <button
          type="button"
          onClick={onClose}
          className="text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          Close
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-600">
            Amount (₹)
          </label>

          <input
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Enter amount"
            required
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-600">
            Description (Optional)
          </label>

          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Account deposit"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !accountNumber}
          className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Creating payment..." : "Proceed to Payment"}
        </button>
      </form>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {message && (
        <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
          {message}
        </p>
      )}
    </div>
  );
}

export default AddMoney;
