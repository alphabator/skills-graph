import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { ActivitiesList } from './pages/ActivitiesList';
import { ActivityForm } from './pages/ActivityForm';
import { SkillDetailPage } from './pages/SkillDetail';
import { SkillForm } from './pages/SkillForm';
import { SkillsList } from './pages/SkillsList';

export function App() {
  return (
    <>
      <header className="topbar">
        <span className="brand">Skills Graph</span>
        <nav>
          <NavLink to="/skills">Skills</NavLink>
          <NavLink to="/activities">Activities</NavLink>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Navigate to="/skills" replace />} />
          <Route path="/skills" element={<SkillsList />} />
          <Route path="/skills/new" element={<SkillForm />} />
          <Route path="/skills/:id" element={<SkillDetailPage />} />
          <Route path="/skills/:id/edit" element={<SkillForm />} />
          <Route path="/activities" element={<ActivitiesList />} />
          <Route path="/activities/new" element={<ActivityForm />} />
          <Route path="/activities/:id" element={<ActivityForm />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
    </>
  );
}
