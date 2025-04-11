import { Home, Headphones, Heart, User, CalendarCheck } from "lucide-react";
import { Link, useLocation } from "wouter";

function Navigation() {
  const [location] = useLocation();
  
  const isActive = (path: string) => location === path;
  
  return (
    <nav className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 px-4 py-2 fixed bottom-0 left-0 right-0">
      <div className="flex justify-around">
        <Link href="/">
          <div className={`flex flex-col items-center p-2 cursor-pointer ${isActive('/') ? 'text-primary dark:text-secondary' : 'text-gray-500 dark:text-gray-400 hover:text-primary dark:hover:text-secondary'}`}>
            <Home className="h-6 w-6" />
            <span className="text-xs mt-1">Home</span>
          </div>
        </Link>
        
        <Link href="/audio">
          <div className={`flex flex-col items-center p-2 cursor-pointer ${isActive('/audio') ? 'text-primary dark:text-secondary' : 'text-gray-500 dark:text-gray-400 hover:text-primary dark:hover:text-secondary'}`}>
            <Headphones className="h-6 w-6" />
            <span className="text-xs mt-1">Audio</span>
          </div>
        </Link>
        
        <Link href="/favorites">
          <div className={`flex flex-col items-center p-2 cursor-pointer ${isActive('/favorites') ? 'text-primary dark:text-secondary' : 'text-gray-500 dark:text-gray-400 hover:text-primary dark:hover:text-secondary'}`}>
            <Heart className="h-6 w-6" />
            <span className="text-xs mt-1">Favorites</span>
          </div>
        </Link>
        
        <Link href="/goals">
          <div className={`flex flex-col items-center p-2 cursor-pointer ${isActive('/goals') ? 'text-primary dark:text-secondary' : 'text-gray-500 dark:text-gray-400 hover:text-primary dark:hover:text-secondary'}`}>
            <CalendarCheck className="h-6 w-6" />
            <span className="text-xs mt-1">Obiettivi</span>
          </div>
        </Link>
        
        <Link href="/profile">
          <div className={`flex flex-col items-center p-2 cursor-pointer ${isActive('/profile') ? 'text-primary dark:text-secondary' : 'text-gray-500 dark:text-gray-400 hover:text-primary dark:hover:text-secondary'}`}>
            <User className="h-6 w-6" />
            <span className="text-xs mt-1">Profile</span>
          </div>
        </Link>
      </div>
    </nav>
  );
}

export default Navigation;
