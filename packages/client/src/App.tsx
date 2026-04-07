import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthContext, useAuthState } from './hooks/useAuth.js';
import LoginPage from './pages/LoginPage.js';
import GroupPage from './pages/GroupPage.js';
import DashboardPage from './pages/DashboardPage.js';
import OverviewPage from './pages/OverviewPage.js';
import BudgetPage from './pages/BudgetPage.js';
import TransactionFormPage from './pages/TransactionFormPage.js';
import CategoryPage from './pages/CategoryPage.js';
import ChatPage from './pages/ChatPage.js';
import GroupSettingsPage from './pages/GroupSettingsPage.js';
import PrivateRoute from './components/PrivateRoute.js';

export default function App() {
  const auth = useAuthState();

  return (
    <AuthContext.Provider value={auth}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/groups"
            element={
              <PrivateRoute>
                <GroupPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/dashboard/:groupId"
            element={
              <PrivateRoute>
                <DashboardPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/dashboard/:groupId/transactions/new"
            element={
              <PrivateRoute>
                <TransactionFormPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/dashboard/:groupId/transactions/:transactionId/edit"
            element={
              <PrivateRoute>
                <TransactionFormPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/dashboard/:groupId/overview"
            element={
              <PrivateRoute>
                <OverviewPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/dashboard/:groupId/budget"
            element={
              <PrivateRoute>
                <BudgetPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/dashboard/:groupId/categories"
            element={
              <PrivateRoute>
                <CategoryPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/dashboard/:groupId/chat"
            element={
              <PrivateRoute>
                <ChatPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/dashboard/:groupId/settings"
            element={
              <PrivateRoute>
                <GroupSettingsPage />
              </PrivateRoute>
            }
          />
          <Route path="/" element={<Navigate to="/groups" replace />} />
          <Route path="*" element={<Navigate to="/groups" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
}
