import React from 'react';
import { User } from '@supabase/supabase-js';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { LogOut, User as UserIcon } from 'lucide-react';
import { Avatar, AvatarFallback } from './ui/avatar';

interface UserProfileCardProps {
  user: User;
  onSignOut: () => Promise<void>;
}

export const UserProfileCard: React.FC<UserProfileCardProps> = ({ user, onSignOut }) => {
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);

  const handleSignOut = async () => {
    setIsLoggingOut(true);
    try {
      await onSignOut();
    } catch (error) {
      console.error('Sign out error:', error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Get user initials for avatar
  const getInitials = (email: string, name?: string): string => {
    if (name) {
      const parts = name.split(' ');
      if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      }
      return name.substring(0, 2).toUpperCase();
    }
    return email.substring(0, 2).toUpperCase();
  };

  const userName = user.user_metadata?.name || user.user_metadata?.full_name || '';
  const initials = getInitials(user.email || '', userName);

  return (
    <div className="fixed top-20 right-4 z-50">
      <Card className="bg-gray-800/95 border-gray-700 backdrop-blur-sm shadow-xl">
        <CardContent className="p-3">
          <div className="flex items-center space-x-3">
            <Avatar className="h-9 w-9 bg-purple-600">
              <AvatarFallback className="bg-purple-600 text-white text-sm">
                {initials}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1 min-w-0">
              {userName && (
                <p className="text-sm font-medium text-white truncate">
                  {userName}
                </p>
              )}
              <p className={`text-xs text-gray-400 truncate ${userName ? '' : 'pt-1'}`}>
                {user.email}
              </p>
            </div>
            
            <Button
              onClick={handleSignOut}
              variant="outline"
              size="sm"
              disabled={isLoggingOut}
              className="border-gray-600 hover:bg-gray-700 hover:text-white h-8"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
