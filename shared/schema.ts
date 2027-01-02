export type User = { id: string; username: string };
export type Quote = { id: number; text: string; category: string };
export type Goal = {
  id: number;
  date: string;
  text: string;
  completed: boolean;
};
export type JournalEntry = { date: string; mood: number; text: string };
export type Preferences = { reminderTime: string | null };
export type Dashboard = {
  goals: Goal[];
  journal: JournalEntry[];
  favorites: number[];
  preferences: Preferences;
};
export const quotes: Quote[] = [
  {
    id: 1,
    text: "Non devi cambiare tutta la tua vita oggi. Ti basta scegliere il prossimo passo.",
    category: "Presenza",
  },
  {
    id: 2,
    text: "La costanza è gentilezza verso il futuro che stai costruendo.",
    category: "Crescita",
  },
  {
    id: 3,
    text: "Anche un giorno difficile può contenere un momento che vale la pena ricordare.",
    category: "Resilienza",
  },
  {
    id: 4,
    text: "Non misurare il tuo valore dalla velocità con cui arrivi.",
    category: "Equilibrio",
  },
  {
    id: 5,
    text: "Il riposo non interrompe il cammino: gli dà spazio.",
    category: "Calma",
  },
  {
    id: 6,
    text: "Una piccola promessa mantenuta a te stesso è già un inizio.",
    category: "Fiducia",
  },
  {
    id: 7,
    text: "Puoi essere in movimento anche quando scegli di fermarti e ascoltare.",
    category: "Consapevolezza",
  },
  {
    id: 8,
    text: "I progressi più importanti non sono sempre quelli che si vedono.",
    category: "Crescita",
  },
  {
    id: 9,
    text: "Non serve una giornata perfetta per fare qualcosa di buono.",
    category: "Resilienza",
  },
  {
    id: 10,
    text: "Prenditi il tempo di distinguere ciò che desideri da ciò che gli altri si aspettano.",
    category: "Chiarezza",
  },
  {
    id: 11,
    text: "Ricorda da dove sei partito, non soltanto dove vorresti arrivare.",
    category: "Gratitudine",
  },
  {
    id: 12,
    text: "Ricominciare non cancella ciò che hai imparato.",
    category: "Coraggio",
  },
];
export function quoteForDate(date: string): Quote {
  const day = Math.floor(Date.parse(date + "T00:00:00Z") / 86400000);
  return (
    quotes[((day % quotes.length) + quotes.length) % quotes.length] ?? quotes[0]
  );
}
