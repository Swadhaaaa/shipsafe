import { Link, Route, Routes } from 'react-router-dom';
import Logo from './components/Logo.jsx';
import Assess from './pages/Assess.jsx';
import Compare from './pages/Compare.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Project from './pages/Project.jsx';
import Result from './pages/Result.jsx';

export default function App() {
  return (
    <>
      <header className="wrap py-5">
        <Link to="/" className="inline-flex items-center gap-2.5 text-ink">
          <Logo />
          <span className="display text-xl">ShipSafe</span>
        </Link>
      </header>
      <main className="pb-20">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/projects/:id" element={<Project />} />
          <Route path="/projects/:id/assess" element={<Assess />} />
          <Route path="/projects/:id/compare" element={<Compare />} />
          <Route path="/assessments/:id" element={<Result />} />
          <Route
            path="*"
            element={
              <div className="wrap py-16">
                <h1 className="display text-4xl">This page does not exist</h1>
                <Link to="/" className="link mt-4 inline-block">Go to the harbour</Link>
              </div>
            }
          />
        </Routes>
      </main>
    </>
  );
}
