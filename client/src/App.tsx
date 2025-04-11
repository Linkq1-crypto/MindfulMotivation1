import { Route, Switch } from "wouter";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import Audio from "@/pages/Audio";
import Favorites from "@/pages/Favorites";
import Profile from "@/pages/Profile";
import GoalJournal from "@/pages/GoalJournal";
import Header from "@/components/Header";
import Navigation from "@/components/Navigation";

function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 px-4 py-6 pb-20 overflow-auto">
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/audio" component={Audio} />
          <Route path="/favorites" component={Favorites} />
          <Route path="/profile" component={Profile} />
          <Route path="/goals" component={GoalJournal} />
          <Route component={NotFound} />
        </Switch>
      </main>
      <Navigation />
      <Toaster />
    </div>
  );
}

export default App;
