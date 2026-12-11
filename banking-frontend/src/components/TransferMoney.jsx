
import { useEffect, useRef, useState } from "react";
import {
  transferMoney,
  getTransaction,
  verifyOTP,
} from "../api/transactionApi";

function TransferMoney({ accountNumber, onClose, onTransferSuccess }) {
  const [receiverAccountNumber, setReceiverAccountNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  const [transactionId, setTransactionId] = useState(null);
  const [transactionStatus, setTransactionStatus] = useState("");
  const [otp, setOtp] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const pollingRef = useRef(false);
  const refreshCalledRef = useRef(false);

  // Refresh dashboard only once after successful completion
  const handleCompleted = () => {
    if (refreshCalledRef.current) return;

    refreshCalledRef.current = true;
    setMessage("Transfer completed successfully.");

    onTransferSuccess?.();
  };

  // Poll transaction status
  useEffect(() => {
    if (!transactionId) return;

    // Stop polling while waiting for OTP or after a terminal status
    if (
      transactionStatus === "PENDING_VERIFICATION" ||
      ["COMPLETED", "FLAGGED", "FAILED", "REFUNDED", "CANCELLED"].includes(
        transactionStatus
      )
    ) {
      return;
    }

    let active = true;
    let intervalId;

    const checkTransaction = async () => {
      if (pollingRef.current) return;

      pollingRef.current = true;

      try {
        const response = await getTransaction(transactionId);

        if (!active) return;

        const status = response.data.status;

        setTransactionStatus(status);

        if (status === "PENDING_VERIFICATION") {
          setMessage("Additional verification is required. Enter your OTP.");
        } else if (status === "COMPLETED") {
          handleCompleted();
        } else if (status === "FLAGGED") {
          setMessage(
            "Transaction flagged by the fraud detection system. Please contact support."
          );
        } else if (status === "FAILED") {
          setMessage(
            "Transaction failed. Your transfer could not be completed."
          );
        } else if (status === "REFUNDED") {
          setMessage(
            "Transaction refunded. The deducted amount has been returned to your account."
          );
        } else if (status === "CANCELLED") {
          setMessage("Transaction cancelled.");
        }
      } catch (err) {
        if (active) {
          setError("Unable to check transaction status.");
        }
      } finally {
        pollingRef.current = false;
      }
    };

    checkTransaction();
    intervalId = setInterval(checkTransaction, 3000);

    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [transactionId, transactionStatus]);

  // Initiate transfer
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!receiverAccountNumber.trim() || !amount || Number(amount) <= 0) {
      setError("Enter a valid receiver account number and amount.");
      return;
    }

    if (receiverAccountNumber.trim() === accountNumber) {
      setError("You cannot transfer money to your own account.");
      return;
    }

    try {
      setLoading(true);

      const response = await transferMoney({
        senderAccountNumber: accountNumber,
        receiverAccountNumber: receiverAccountNumber.trim(),
        amount: Number(amount),
        description: description.trim(),
      });

      const transaction = response.data;

      refreshCalledRef.current = false;

      setTransactionId(transaction.id);
      setTransactionStatus(transaction.status);
      setMessage("Transfer initiated. Checking transaction status...");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to initiate transfer."
      );
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP
  const handleVerifyOTP = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);

      const response = await verifyOTP(transactionId, otp);
      const status = response.data.status;

      setTransactionStatus(status);
      setOtp("");

      if (status === "COMPLETED") {
        handleCompleted();
      } else if (status === "FLAGGED") {
        setMessage(
          "Transaction flagged by the fraud detection system. Please contact support."
        );
      } else if (status === "REFUNDED") {
        setMessage(
          "Transaction refunded. The deducted amount has been returned to your account."
        );
      } else if (status === "FAILED") {
        setMessage(
          "Transaction failed. Your transfer could not be completed."
        );
      } else {
        setMessage(`OTP submitted. Current status: ${status}`);
      }
    } catch (err) {
  const errorMessage =
    err.response?.data?.message || "OTP verification failed.";

  try {
    const latestResponse = await getTransaction(transactionId);
    const latestStatus = latestResponse.data.status;

    setTransactionStatus(latestStatus);

    if (latestStatus === "FLAGGED") {
      setMessage(
        "Transaction flagged. Your account may have been blocked and the amount refunded."
      );
    } else if (latestStatus === "REFUNDED") {
      setMessage(
        "Transaction refunded. The deducted amount has been returned."
      );
    } else {
      setError(errorMessage);
    }
  } catch {
    setError(errorMessage);
  }
} finally {
      setLoading(false);
    }
  };

  const isTerminal = [
    "COMPLETED",
    "FLAGGED",
    "FAILED",
    "REFUNDED",
    "CANCELLED",
  ].includes(transactionStatus);

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-lg font-bold text-[#172B4D]">
          Transfer Money
        </h2>

        <button
          type="button"
          onClick={onClose}
          className="text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          Close
        </button>
      </div>

      {!transactionId && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-600">
              Receiver Account Number
            </label>

            <input
              type="text"
              value={receiverAccountNumber}
              onChange={(e) => setReceiverAccountNumber(e.target.value)}
              placeholder="Enter receiver account number"
              required
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
            />
          </div>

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
              placeholder="e.g. Rent payment"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !accountNumber}
            className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Processing..." : "Continue"}
          </button>
        </form>
      )}

      {transactionId && (
        <div className="space-y-4">
          <div className="rounded-xl bg-blue-50 p-4">
            <p className="text-sm font-medium text-blue-700">
              Transaction ID
            </p>

            <p className="mt-1 break-all text-sm text-blue-900">
              {transactionId}
            </p>

            <p className="mt-3 text-sm font-medium text-blue-700">
              Status: {transactionStatus}
            </p>
          </div>

          {transactionStatus === "PENDING_VERIFICATION" && (
            <form onSubmit={handleVerifyOTP} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-600">
                  Enter 6-digit OTP
                </label>

                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, ""))
                  }
                  placeholder="Enter OTP"
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm tracking-widest outline-none focus:border-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {loading ? "Verifying..." : "Verify OTP"}
              </button>
            </form>
          )}

          {isTerminal && (
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-200"
            >
              Close
            </button>
          )}
        </div>
      )}

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {message && (
        <p
          className={`mt-4 rounded-lg p-3 text-sm ${
            transactionStatus === "COMPLETED"
              ? "bg-emerald-50 text-emerald-700"
              : ["FAILED", "FLAGGED", "REFUNDED", "CANCELLED"].includes(
                    transactionStatus
                  )
                ? "bg-red-50 text-red-700"
                : "bg-blue-50 text-blue-700"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}

export default TransferMoney;
