import { LayoutDashboard, Scan, User } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

interface LayoutProps {
    children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
    const navigate = useNavigate();
    const location = useLocation();
    const currentPath = location.pathname;

    const navItems = [
        { id: '/', label: 'Dashboard', icon: LayoutDashboard },
        { id: '/scanner', label: 'Scan', icon: Scan },
        { id: '/profile', label: 'Profile', icon: User },
    ];

    const isActive = (path: string) => {
        if (path === '/' && currentPath === '/') return true;
        if (path !== '/' && currentPath.startsWith(path)) return true;
        return false;
    };

    return (
        <div className="min-h-screen bg-background flex flex-col">
            {/* Desktop Header */}
            <header className="hidden md:flex items-center justify-between px-6 py-4 border-b bg-card">
                <h1 className="text-xl font-bold text-primary">NutriTrack</h1>
                <nav className="flex gap-6">
                    {navItems.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => navigate(item.id)}
                            className={`flex items-center gap-2 text-sm font-medium transition-colors ${isActive(item.id) ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                                }`}
                        >
                            <item.icon className="w-4 h-4" />
                            {item.label}
                        </button>
                    ))}
                </nav>
            </header>

            {/* Main Content */}
            <main className="flex-1 p-4 md:p-6 max-w-4xl mx-auto w-full pb-20 md:pb-6">
                {children}
            </main>

            {/* Mobile Bottom Nav */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t flex justify-around py-3 px-2 z-50 safe-area-bottom">
                {navItems.map((item) => (
                    <button
                        key={item.id}
                        onClick={() => navigate(item.id)}
                        className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-colors ${isActive(item.id) ? 'text-primary bg-primary/10' : 'text-muted-foreground'
                            }`}
                    >
                        <item.icon className="w-5 h-5" />
                        <span className="text-[10px] font-medium">{item.label}</span>
                    </button>
                ))}
            </nav>
        </div>
    );
}
