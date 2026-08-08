import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { usersApi } from '../services';
import { getErrorMessage } from '../services/api';
import type { User } from '../types';
import {
  Badge,
  Button,
  ErrorState,
  FieldError,
  Input,
  Label,
  LoadingState,
  Modal,
  PageHeader,
  Select,
} from '../components/ui';
import { ROLE_LABELS, formatDateTime } from '../utils/format';

const schema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['ADMIN', 'SALES', 'WAREHOUSE', 'ACCOUNTS']),
});

type FormValues = z.infer<typeof schema>;

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'SALES' },
  });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await usersApi.list();
      setUsers(res.data.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load users'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const onCreate = async (values: FormValues) => {
    try {
      await usersApi.create(values);
      toast.success('User created');
      setOpen(false);
      reset({ name: '', email: '', password: '', role: 'SALES' });
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to create user'));
    }
  };

  const toggleActive = async (user: User) => {
    try {
      await usersApi.update(user.id, { isActive: !user.isActive });
      toast.success(user.isActive ? 'User deactivated' : 'User activated');
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to update user'));
    }
  };

  const changeRole = async (user: User, role: string) => {
    try {
      await usersApi.update(user.id, { role });
      toast.success('Role updated');
      setEditUser(null);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to change role'));
    }
  };

  if (loading) return <LoadingState label="Loading users..." />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q);
    const matchesRole = !roleFilter || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle="Admin user management, roles, and activation."
        actions={<Button onClick={() => setOpen(true)}>Create User</Button>}
      />

      <div className="mb-4 grid gap-3 md:grid-cols-2">
        <Input
          placeholder="Search name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="">All roles</option>
          <option value="ADMIN">Admin</option>
          <option value="SALES">Sales</option>
          <option value="WAREHOUSE">Warehouse</option>
          <option value="ACCOUNTS">Accounts</option>
        </Select>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-brand-50 text-xs uppercase tracking-wide text-ink-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Last Login</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id} className="border-t border-line">
                <td className="px-4 py-3 font-medium">{u.name}</td>
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3">
                  <Badge tone="info">{ROLE_LABELS[u.role]}</Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={u.isActive === false ? 'danger' : 'success'}>
                    {u.isActive === false ? 'Inactive' : 'Active'}
                  </Badge>
                </td>
                <td className="px-4 py-3">{formatDateTime(u.lastLoginAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button className="text-brand-700" onClick={() => setEditUser(u)}>
                      Role
                    </button>
                    <button className="text-brand-700" onClick={() => void toggleActive(u)}>
                      {u.isActive === false ? 'Activate' : 'Deactivate'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filtered.length === 0 ? (
        <p className="mt-4 text-sm text-ink-500">No users match your search/filter.</p>
      ) : null}

      <Modal open={open} title="Create User" onClose={() => setOpen(false)}>
        <form className="space-y-3" onSubmit={handleSubmit(onCreate)}>
          <div>
            <Label>Name</Label>
            <Input {...register('name')} />
            <FieldError message={errors.name?.message} />
          </div>
          <div>
            <Label>Email</Label>
            <Input type="email" {...register('email')} />
            <FieldError message={errors.email?.message} />
          </div>
          <div>
            <Label>Password</Label>
            <Input type="password" {...register('password')} />
            <FieldError message={errors.password?.message} />
          </div>
          <div>
            <Label>Role</Label>
            <Select {...register('role')}>
              <option value="ADMIN">Admin</option>
              <option value="SALES">Sales</option>
              <option value="WAREHOUSE">Warehouse</option>
              <option value="ACCOUNTS">Accounts</option>
            </Select>
          </div>
          <Button disabled={isSubmitting}>{isSubmitting ? 'Creating...' : 'Create User'}</Button>
        </form>
      </Modal>

      <Modal open={Boolean(editUser)} title="Change Role" onClose={() => setEditUser(null)}>
        {editUser ? (
          <div className="space-y-3">
            <p className="text-sm">
              Update role for <strong>{editUser.name}</strong>
            </p>
            <Select
              defaultValue={editUser.role}
              onChange={(e) => void changeRole(editUser, e.target.value)}
            >
              <option value="ADMIN">Admin</option>
              <option value="SALES">Sales</option>
              <option value="WAREHOUSE">Warehouse</option>
              <option value="ACCOUNTS">Accounts</option>
            </Select>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
