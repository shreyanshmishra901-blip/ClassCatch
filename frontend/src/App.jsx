import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import { TaskProvider } from "./context/TaskContext";
import AuthPage from "./pages/AuthPage";
import CalendarPage from "./pages/CalendarPage";
import CapturePage from "./pages/CapturePage";
import DashboardPage from "./pages/DashboardPage";
import TasksPage from "./pages/TasksPage";

export default function App() {
  return (
    <TaskProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<DashboardPage />} />
            <Route path="capture" element={<CapturePage />} />
            <Route path="tasks" element={<TasksPage />} />
            <Route path="calendar" element={<CalendarPage />} />
            <Route path="auth" element={<AuthPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </TaskProvider>
  );
}
