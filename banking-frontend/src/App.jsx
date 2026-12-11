import Dashboard from "./pages/Dashboard";
import { AuthProvider } from "./auth/AuthContext.jsx";

function App() {
  return (
    <AuthProvider>
      <Dashboard />
    </AuthProvider>
  );
}

export default App;