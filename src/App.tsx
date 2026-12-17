import { AccountPortal } from './components/AccountPortal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginPage } from './components/LoginPage';
import { AuthProvider, useAuth } from './context/AuthContext';

function PortalRouter() {
  const { authReady, user } = useAuth();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <span
            className="h-6 w-6 rounded-full border-2 border-slate-300 border-t-slate-900 animate-spin"
            aria-hidden="true"
          />
          <span className="text-sm font-medium">در حال بررسی وضعیت ورود...</span>
        </div>
      </div>
    );
  }

  return user ? <AccountPortal /> : <LoginPage />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PortalRouter />
      </AuthProvider>
    </ErrorBoundary>
  );
}
