import { useState } from "react";
import { getAccount } from "../api/accountApi";

function AccountApiTest() {
  const [accountNumber, setAccountNumber] = useState("");
  const [account, setAccount] = useState(null);
  const [error, setError] = useState("");

  const handleTest = async () => {
    try {
      setError("");
      setAccount(null);

      const response = await getAccount(accountNumber);
      setAccount(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Something went wrong"
      );
    }
  };

  return (
    <div className="space-y-4 rounded-xl bg-white p-6 shadow">
      <h2 className="text-lg font-bold">Account API Test</h2>

      <input
        type="text"
        value={accountNumber}
        onChange={(e) => setAccountNumber(e.target.value)}
        placeholder="Enter account number"
        className="w-full rounded-lg border p-3"
      />

      <button
        onClick={handleTest}
        disabled={!accountNumber.trim()}
        className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
      >
        Test Account API
      </button>

      {account && (
        <pre className="overflow-x-auto rounded-lg bg-slate-100 p-4 text-sm">
          {JSON.stringify(account, null, 2)}
        </pre>
      )}

      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}
    </div>
  );
}

export default AccountApiTest;