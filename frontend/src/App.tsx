import { BrowserRouter, Route, Routes } from "react-router-dom";

function StarterPlaceholder() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
      <div className="max-w-lg w-full rounded-2xl bg-white p-8 shadow-sm border border-slate-200 text-center space-y-4">
        <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          Part 0 Template Ready
        </span>
        <h1 className="text-2xl font-bold text-slate-900">
          FZPTL Service Booking &amp; Order Management
        </h1>
        <p className="text-sm text-slate-600">
          React 19 + Vite + React Router v7 + TypeScript + Tailwind CSS starter is configured and ready for Part 1.
        </p>
      </div>
    </main>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<StarterPlaceholder />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
