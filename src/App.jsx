import { AnimatePresence, motion } from "framer-motion";
import { BrowserRouter, Link, Route, Routes, useLocation } from "react-router-dom";
import BookDetails from "./pages/BookDetails";
import Home from "./pages/Home";
import Reader from "./pages/Reader";

export default function App() {
  return (
    <BrowserRouter>
      <AnimatedRoutes />
    </BrowserRouter>
  );
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.28, ease: "easeOut" }}
      >
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/book/:id" element={<BookDetails />} />
          <Route path="/read/:id" element={<Reader />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-[var(--page-bg)] px-6 text-center text-[var(--page-ink)]">
      <div>
        <h1 className="font-serif text-5xl font-black">Lost between the pages?</h1>
        <p className="mt-4 text-[var(--page-muted)]">That corner of the library does not exist.</p>
        <Link to="/" className="button-ink mt-8 inline-block">Go home</Link>
      </div>
    </main>
  );
}