import { Quote } from "@shared/schema";
import QuoteCard from "@/components/QuoteCard";

interface PopularQuotesProps {
  quotes: Quote[];
}

function PopularQuotes({ quotes }: PopularQuotesProps) {
  return (
    <div className="space-y-3">
      {quotes.map(quote => (
        <QuoteCard key={quote.id} quote={quote} />
      ))}
    </div>
  );
}

export default PopularQuotes;
