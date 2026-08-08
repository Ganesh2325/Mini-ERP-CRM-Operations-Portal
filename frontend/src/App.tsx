import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CustomersPage from './pages/CustomersPage';
import CustomerFormPage from './pages/CustomerFormPage';
import CustomerDetailPage from './pages/CustomerDetailPage';
import ProductsPage from './pages/ProductsPage';
import ProductFormPage from './pages/ProductFormPage';
import StockMovementsPage from './pages/StockMovementsPage';
import StockInPage from './pages/StockInPage';
import ChallansPage from './pages/ChallansPage';
import ChallanFormPage from './pages/ChallanFormPage';
import ChallanDetailPage from './pages/ChallanDetailPage';
import UsersPage from './pages/UsersPage';
import FollowUpsPage from './pages/FollowUpsPage';
import AuditLogsPage from './pages/AuditLogsPage';
import RolesPage from './pages/RolesPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="customers/:id" element={<CustomerDetailPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="stock" element={<StockMovementsPage />} />
          <Route path="challans" element={<ChallansPage />} />
          <Route path="challans/:id" element={<ChallanDetailPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute permissions={['customer:create', 'customer:update']} />}>
        <Route element={<AppLayout />}>
          <Route path="customers/new" element={<CustomerFormPage />} />
          <Route path="customers/:id/edit" element={<CustomerFormPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute permissions={['followup:read']} />}>
        <Route element={<AppLayout />}>
          <Route path="follow-ups" element={<FollowUpsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute permissions={['challan:create']} />}>
        <Route element={<AppLayout />}>
          <Route path="challans/new" element={<ChallanFormPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute permissions={['product:create', 'product:update']} />}>
        <Route element={<AppLayout />}>
          <Route path="products/new" element={<ProductFormPage />} />
          <Route path="products/:id/edit" element={<ProductFormPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute permissions={['stock:in']} />}>
        <Route element={<AppLayout />}>
          <Route path="stock/in" element={<StockInPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute permissions={['user:read']} />}>
        <Route element={<AppLayout />}>
          <Route path="users" element={<UsersPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute permissions={['roles:read']} />}>
        <Route element={<AppLayout />}>
          <Route path="roles" element={<RolesPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute permissions={['audit:read']} />}>
        <Route element={<AppLayout />}>
          <Route path="audit-logs" element={<AuditLogsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
