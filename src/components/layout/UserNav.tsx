'use client';

import { useAuthContext } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { LogOut, ChevronsUpDown } from 'lucide-react';
import { useRouter } from 'next/navigation';

export function UserNav({ showDetails = false }: { showDetails?: boolean }) {
  const { user, logOut } = useAuthContext();
  const router = useRouter();

  const handleLogout = async () => {
    await logOut();
    router.push('/login');
  };

  if (!user) return null;

  const displayName = user.displayName || user.email?.split('@')[0] || 'Account';
  const initials = (user.displayName || user.email || 'U')
    .slice(0, 2)
    .toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          showDetails ? (
            <Button
              variant="ghost"
              className="w-full justify-between px-2.5 py-2 h-auto rounded-xl hover:bg-sidebar-accent"
              aria-label="Account menu"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className="bg-primary/15 text-primary font-semibold text-xs">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col items-start min-w-0 text-left">
                  <span className="text-sm font-medium leading-tight truncate max-w-[130px]">
                    {displayName}
                  </span>
                  <span className="text-xs text-muted-foreground leading-tight truncate max-w-[130px]">
                    {user.email}
                  </span>
                </div>
              </div>
              <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            </Button>
          ) : (
            <Button
              variant="ghost"
              className="relative h-9 w-9 rounded-full p-0"
              aria-label="Account menu"
            >
              <Avatar className="h-9 w-9">
                <AvatarFallback className="bg-primary/15 text-primary font-semibold text-xs">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </Button>
          )
        }
      />
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <div className="flex flex-col space-y-0.5">
              <p className="text-sm font-medium leading-none">{displayName}</p>
              <p className="text-xs leading-none text-muted-foreground truncate">
                {user.email}
              </p>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={handleLogout}
          variant="destructive"
        >
          <LogOut className="mr-2 h-4 w-4" />
          <span>Log out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
