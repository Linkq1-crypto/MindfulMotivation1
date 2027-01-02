import { useState } from "react";
import { format, parseISO, startOfMonth, endOfMonth } from "date-fns";
import { it } from "date-fns/locale";
import { motion } from "framer-motion";
import { Calendar as CalendarIcon, CheckCircle2, Trash2, Plus, Loader2 } from "lucide-react";

import { type DailyGoal } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

function GoalJournal() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [date, setDate] = useState<Date>(new Date());
  const [selectedMonth, setSelectedMonth] = useState<Date>(new Date());
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newGoalText, setNewGoalText] = useState("");

  // Format the date for display
  const formattedDate = format(date, "d MMMM yyyy", { locale: it });
  const formattedMonth = format(selectedMonth, "MMMM yyyy", { locale: it });

  // Calculate start and end of the selected month for the goals list
  const monthStart = startOfMonth(selectedMonth);
  const monthEnd = endOfMonth(selectedMonth);

  // Query daily goal for the selected date
  const {
    data: dailyGoal,
    isLoading: isLoadingDailyGoal,
  } = useQuery({
    queryKey: ["/api/goals/daily", format(date, "yyyy-MM-dd")],
    queryFn: async () => {
      const result = await apiRequest<DailyGoal | null>(
        "GET", 
        `/api/goals/daily?date=${format(date, "yyyy-MM-dd")}`
      );
      return result;
    }
  });

  // Query all goals for the selected month
  const {
    data: monthlyGoals = [],
    isLoading: isLoadingMonthlyGoals,
  } = useQuery({
    queryKey: ["/api/goals", format(monthStart, "yyyy-MM-dd"), format(monthEnd, "yyyy-MM-dd")],
    queryFn: async () => {
      const result = await apiRequest<DailyGoal[]>(
        "GET", 
        `/api/goals?start=${format(monthStart, "yyyy-MM-dd")}&end=${format(monthEnd, "yyyy-MM-dd")}`
      );
      return result;
    }
  });

  // Create goal mutation
  const createGoalMutation = useMutation({
    mutationFn: async (goalText: string) => {
      return await apiRequest<DailyGoal>("POST", "/api/goals", {
        userId: 1, // Simplified - in a real app, this would come from auth
        goalDate: format(date, "yyyy-MM-dd"),
        goalText
      });
    },
    onSuccess: () => {
      // Invalidate both daily goal query and monthly goals query
      queryClient.invalidateQueries({ queryKey: ["/api/goals/daily"] });
      queryClient.invalidateQueries({ queryKey: ["/api/goals"] });
      
      toast({
        title: "Obiettivo aggiunto",
        description: "Il tuo obiettivo è stato aggiunto con successo.",
      });
      
      // Reset form
      setNewGoalText("");
      setIsAddDialogOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Errore",
        description: `Non è stato possibile aggiungere l'obiettivo: ${error}`,
        variant: "destructive",
      });
    }
  });

  // Complete goal mutation
  const completeGoalMutation = useMutation({
    mutationFn: async (goalId: number) => {
      return await apiRequest<DailyGoal>("POST", `/api/goals/${goalId}/complete`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/goals/daily"] });
      queryClient.invalidateQueries({ queryKey: ["/api/goals"] });
      
      toast({
        title: "Obiettivo completato",
        description: "Complimenti per aver raggiunto il tuo obiettivo!",
      });
    },
    onError: (error) => {
      toast({
        title: "Errore",
        description: `Non è stato possibile completare l'obiettivo: ${error}`,
        variant: "destructive",
      });
    }
  });

  // Delete goal mutation
  const deleteGoalMutation = useMutation({
    mutationFn: async (goalId: number) => {
      return await apiRequest("DELETE", `/api/goals/${goalId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/goals/daily"] });
      queryClient.invalidateQueries({ queryKey: ["/api/goals"] });
      
      toast({
        title: "Obiettivo eliminato",
        description: "L'obiettivo è stato eliminato con successo.",
      });
    },
    onError: (error) => {
      toast({
        title: "Errore",
        description: `Non è stato possibile eliminare l'obiettivo: ${error}`,
        variant: "destructive",
      });
    }
  });

  // Handle date change
  const handleDateChange = (newDate: Date | undefined) => {
    if (newDate) {
      setDate(newDate);
      // If the month changes, update selected month too
      if (newDate.getMonth() !== selectedMonth.getMonth() || 
          newDate.getFullYear() !== selectedMonth.getFullYear()) {
        setSelectedMonth(newDate);
      }
    }
  };

  // Handle month change
  const handleMonthChange = (newDate: Date | undefined) => {
    if (newDate) {
      setSelectedMonth(newDate);
    }
  };

  // Handle adding a new goal
  const handleAddGoal = () => {
    if (newGoalText.trim()) {
      createGoalMutation.mutate(newGoalText);
    } else {
      toast({
        title: "Campo richiesto",
        description: "Per favore inserisci un testo per l'obiettivo.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-3xl font-bold mb-8 text-center bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
          Diario degli Obiettivi
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Calendar Column */}
          <div className="md:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Calendario</CardTitle>
                <CardDescription>Seleziona una data per visualizzare o aggiungere un obiettivo</CardDescription>
              </CardHeader>
              <CardContent>
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={handleDateChange}
                  className="rounded-md border shadow w-full"
                  locale={it}
                />
              </CardContent>
            </Card>
          </div>

          {/* Daily Goal Column */}
          <div className="md:col-span-2">
            <Card className="h-full">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-xl">Obiettivo del Giorno</CardTitle>
                  <CardDescription>{formattedDate}</CardDescription>
                </div>
                <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                  <DialogTrigger asChild>
                    <Button disabled={Boolean(dailyGoal)} className="flex items-center gap-2">
                      <Plus size={16} />
                      <span>Aggiungi</span>
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Aggiungi un nuovo obiettivo</DialogTitle>
                      <DialogDescription>
                        Crea un obiettivo giornaliero per {formattedDate}
                      </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                      <Label htmlFor="goalText">Descrizione dell'obiettivo</Label>
                      <Input 
                        id="goalText" 
                        value={newGoalText} 
                        onChange={(e) => setNewGoalText(e.target.value)} 
                        placeholder="Scrivi il tuo obiettivo qui..."
                        className="mt-2"
                      />
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>Annulla</Button>
                      <Button 
                        onClick={handleAddGoal} 
                        disabled={createGoalMutation.isPending}
                      >
                        {createGoalMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Salvataggio...
                          </>
                        ) : "Salva"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {isLoadingDailyGoal ? (
                  <div className="flex justify-center items-center h-40">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : dailyGoal ? (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="p-4 border rounded-md"
                  >
                    <div className="flex items-start justify-between">
                      <div className={`text-lg ${dailyGoal.isCompleted ? 'line-through text-gray-500' : ''}`}>
                        {dailyGoal.goalText}
                      </div>
                      <div className="flex space-x-2">
                        {!dailyGoal.isCompleted && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => completeGoalMutation.mutate(dailyGoal.id)}
                            disabled={completeGoalMutation.isPending}
                          >
                            <CheckCircle2 className="h-4 w-4 text-green-500" />
                          </Button>
                        )}
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => deleteGoalMutation.mutate(dailyGoal.id)}
                          disabled={deleteGoalMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                    {dailyGoal.isCompleted && dailyGoal.completedAt && (
                      <div className="mt-2 text-sm text-gray-500">
                        Completato il {format(new Date(dailyGoal.completedAt), "d MMMM yyyy 'alle' HH:mm", { locale: it })}
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <div className="text-center p-10 text-gray-500">
                    Nessun obiettivo impostato per questa data. Clicca su "Aggiungi" per crearne uno nuovo.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Monthly Goals List */}
        <Card className="mt-8">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-xl">Obiettivi del Mese</CardTitle>
              <CardDescription>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="flex items-center gap-2">
                      <CalendarIcon className="h-4 w-4" />
                      <span>{formattedMonth}</span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={selectedMonth}
                      onSelect={handleMonthChange}
                      initialFocus
                      locale={it}
                    />
                  </PopoverContent>
                </Popover>
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {isLoadingMonthlyGoals ? (
              <div className="flex justify-center items-center h-40">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : monthlyGoals.length > 0 ? (
              <div className="space-y-4">
                {monthlyGoals.map((goal) => (
                  <motion.div 
                    key={goal.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 border rounded-md flex items-start justify-between"
                  >
                    <div>
                      <div className={`font-medium ${goal.isCompleted ? 'line-through text-gray-500' : ''}`}>
                        {goal.goalText}
                      </div>
                      <div className="text-sm text-gray-500 mt-1">
                        {format(parseISO(String(goal.goalDate)), "d MMMM yyyy", { locale: it })}
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      {!goal.isCompleted ? (
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => completeGoalMutation.mutate(goal.id)}
                          disabled={completeGoalMutation.isPending}
                        >
                          <CheckCircle2 className="h-4 w-4 text-green-500" />
                        </Button>
                      ) : (
                        <span className="text-sm text-green-500 flex items-center">
                          <CheckCircle2 className="h-4 w-4 mr-1" /> Completato
                        </span>
                      )}
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => deleteGoalMutation.mutate(goal.id)}
                        disabled={deleteGoalMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center p-10 text-gray-500">
                Nessun obiettivo registrato per questo mese.
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

export default GoalJournal;