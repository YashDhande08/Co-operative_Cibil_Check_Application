import { NavLink } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Building2,
  Users,
  HandCoins,
  AlertTriangle,
  Scale,
  Bell,
  FileText,
  UserCog,
  Shield,
} from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'LOAN_OFFICER', 'RECOVERY_OFFICER'] },
  { to: '/tenants', icon: Building2, label: 'Institutions', roles: ['SUPER_ADMIN'] },
  { to: '/borrowers', icon: Users, label: 'Borrowers', roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'LOAN_OFFICER', 'RECOVERY_OFFICER'] },
  { to: '/loans', icon: HandCoins, label: 'Loans', roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'LOAN_OFFICER', 'RECOVERY_OFFICER'] },
  { to: '/npa', icon: AlertTriangle, label: 'NPA Monitor', roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'LOAN_OFFICER', 'RECOVERY_OFFICER'] },
  { to: '/legal', icon: Scale, label: 'Legal Recovery', roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'RECOVERY_OFFICER'] },
  { to: '/users', icon: UserCog, label: 'Users', roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN'] },
  { to: '/audit', icon: FileText, label: 'Audit Logs', roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN'] },
  { to: '/notifications', icon: Bell, label: 'Notifications', roles: ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'LOAN_OFFICER', 'RECOVERY_OFFICER'] },
];

export function Sidebar() {
  const { user } = useAuth();

  const filtered = navItems.filter((item) => user && item.roles.includes(user.role));

  return (
    <aside className="flex h-full w-64 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center gap-3 border-b border-sidebar-accent px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
          <Shield className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="text-sm font-bold">CCIP</p>
          <p className="text-xs text-sidebar-foreground/60">Credit Intelligence</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-4">
        {filtered.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-white'
                  : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground'
              )
            }
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      {user?.tenant && (
        <div className="border-t border-sidebar-accent p-4">
          <p className="text-xs text-sidebar-foreground/50">Institution</p>
          <p className="truncate text-sm font-medium">{user.tenant.name}</p>
        </div>
      )}
    </aside>
  );
}
