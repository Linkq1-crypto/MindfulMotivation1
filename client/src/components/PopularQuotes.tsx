import { Quote } from "@shared/schema";
import QuoteCard from "@/components/QuoteCard";
import { motion } from "framer-motion";

interface PopularQuotesProps {
  quotes: Quote[];
}

function PopularQuotes({ quotes }: PopularQuotesProps) {
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.3
      }
    }
  };
  
  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <motion.div 
      className="space-y-3"
      variants={container}
      initial="hidden"
      animate="show"
    >
      {quotes.map((quote, index) => (
        <motion.div 
          key={quote.id}
          variants={item}
          custom={index}
          transition={{ duration: 0.4 }}
        >
          <QuoteCard quote={quote} />
        </motion.div>
      ))}
    </motion.div>
  );
}

export default PopularQuotes;
