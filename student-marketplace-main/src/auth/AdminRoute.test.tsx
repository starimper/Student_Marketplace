import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AdminRoute } from './AdminRoute';
import { useAuth } from './AuthContext';

vi.mock('./AuthContext', () => ({
  useAuth: vi.fn(),
}));

const mockedUseAuth = vi.mocked(useAuth);

function renderAdmin(): void {
  render(
    <MemoryRouter initialEntries={['/admin']}>
      <Routes>
        <Route path="/login" element={<div>Login page</div>} />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <div>Admin content</div>
            </AdminRoute>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

describe('AdminRoute', () => {
  it('sends a guest to the login page', () => {
    mockedUseAuth.mockReturnValue({ user: null, loading: false } as any);
    renderAdmin();
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('shows 403 to a student', () => {
    mockedUseAuth.mockReturnValue({
      user: { id: '2', name: 'Student', emailVerified: true, role: 'student' },
      loading: false,
    } as any);
    renderAdmin();
    expect(screen.getByText('403')).toBeInTheDocument();
    expect(screen.queryByText('Admin content')).not.toBeInTheDocument();
  });

  it('lets an administrator in', () => {
    mockedUseAuth.mockReturnValue({
      user: { id: '1', name: 'Admin', emailVerified: true, role: 'admin' },
      loading: false,
    } as any);
    renderAdmin();
    expect(screen.getByText('Admin content')).toBeInTheDocument();
  });
});
