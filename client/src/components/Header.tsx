import { useTheme } from "@/context/ThemeContext";
import { Moon, Sun, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

function Header() {
  const { theme, toggleTheme } = useTheme();
  
  return (
    <header className="px-4 py-3 flex justify-between items-center border-b border-gray-200 dark:border-gray-800">
      <Link href="/">
        <h1 className="text-xl font-heading font-semibold text-primary dark:text-secondary cursor-pointer">
          MotivaMe
        </h1>
      </Link>
      
      <div className="flex items-center space-x-2">
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {theme === "dark" ? (
            <Sun className="h-5 w-5" />
          ) : (
            <Moon className="h-5 w-5" />
          )}
        </Button>
        
        <Link href="/profile">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 transition-colors"
            aria-label="Settings"
          >
            <Settings className="h-5 w-5" />
          </Button>
        </Link>
      </div>
    </header>
  );
}

export default Header;
